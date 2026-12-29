import express from "express";
import type { AddressInfo } from "node:net";
import sharp from "sharp";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { errorHandler } from "../middleware/errorHandler.js";
import { createAiRouter } from "./ai.routes.js";

// The route chain with a fake AI and a fake daily counter: no network beyond loopback, no database.
const ai = vi.hoisted(() => ({ extractItems: vi.fn() }));
const daily = vi.hoisted(() => ({ reserveDailyAiCall: vi.fn() }));
vi.mock("../ai/snapToAdd.js", () => ai);
vi.mock("../services/aiUsage.service.js", () => daily);

let photo: Buffer;
beforeAll(async () => {
  photo = await sharp({ create: { width: 20, height: 20, channels: 3, background: "#333" } }).png().toBuffer();
});
beforeEach(() => {
  ai.extractItems.mockReset().mockResolvedValue({ items: [], skippedCount: 0 });
  daily.reserveDailyAiCall.mockReset().mockResolvedValue(true);
});

// A fresh app (and so fresh hourly counters) per test. The x-user header stands in for the session.
const start = async (limits = { user: 2, demo: 1 }, uploadsPerHour = 60) => {
  const app = express();
  app.set("trust proxy", 1);
  app.use((req, _res, next) => {
    const id = req.get("x-user");
    req.isAuthenticated = (() => Boolean(id)) as typeof req.isAuthenticated;
    if (id) req.user = { id, userName: id, email: `${id}@x.test`, isDemo: id === "guest" };
    next();
  });
  app.use("/api/ai", createAiRouter(limits, uploadsPerHour));
  app.use(errorHandler);
  const server = app.listen(0);
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/ai/snap-to-add`;

  const send = async (user = "ann", file: Buffer = photo, type = "image/png", ip = "1.1.1.1"): Promise<number> => {
    const body = new FormData();
    body.append("image", new Blob([new Uint8Array(file)], { type }), "photo");
    const res = await fetch(url, { method: "POST", body, headers: { "x-user": user, "x-forwarded-for": ip } });
    await res.arrayBuffer();
    return res.status;
  };
  return { url, send };
};

describe("POST /api/ai/snap-to-add", () => {
  it("requires a session before the upload is looked at", async () => {
    const { send } = await start();
    expect(await send("", Buffer.from("junk"), "text/plain")).toBe(401);
  });

  it("rejects bad files without using any allowance", async () => {
    const { url, send } = await start({ user: 1, demo: 1 });
    expect((await fetch(url, { method: "POST", headers: { "x-user": "ann" } })).status).toBe(400);
    expect(await send("ann", Buffer.from("hello"), "text/plain")).toBe(415);
    expect(await send("ann", Buffer.from("not really a png"))).toBe(400);
    expect(await send("ann", Buffer.alloc(10 * 1024 * 1024 + 1))).toBe(413);
    expect(daily.reserveDailyAiCall).not.toHaveBeenCalled();
    expect(await send()).toBe(200);
  });

  it("sends the AI a JPEG no larger than 1568px", async () => {
    const { send } = await start();
    const big = await sharp({ create: { width: 3000, height: 1000, channels: 3, background: "#333" } }).png().toBuffer();
    await send("ann", big);
    const meta = await sharp(ai.extractItems.mock.calls[0]?.[0] as Buffer).metadata();
    expect(meta).toMatchObject({ format: "jpeg", width: 1568 });
  });

  it("throttles uploads per IP before the file is read, rejected files included", async () => {
    const { send } = await start({ user: 10, demo: 5 }, 2);
    expect(await send("ann", Buffer.from("hello"), "text/plain")).toBe(415);
    expect(await send("bob")).toBe(200);
    expect(await send("ann", Buffer.from("hello"), "text/plain")).toBe(429); // not 415: never read
    expect(await send("ann", photo, "image/png", "2.2.2.2")).toBe(200);
    expect(await send("", photo)).toBe(401); // no session is rejected first
  });

  it("rejects an image over 60 megapixels with 413, without using AI allowance", async () => {
    const { send } = await start();
    const huge = await sharp({ create: { width: 7800, height: 7800, channels: 3, background: "#333" }, limitInputPixels: false })
      .png()
      .toBuffer();
    expect(await send("ann", huge)).toBe(413);
    expect(daily.reserveDailyAiCall).not.toHaveBeenCalled();
    expect(ai.extractItems).not.toHaveBeenCalled();
  }, 30_000);

  it("limits a real user per account, whatever their IP", async () => {
    const { send } = await start();
    expect(await send("ann", photo, "image/png", "1.1.1.1")).toBe(200);
    expect(await send("ann", photo, "image/png", "2.2.2.2")).toBe(200);
    expect(await send("ann", photo, "image/png", "3.3.3.3")).toBe(429);
    expect(await send("bob")).toBe(200);
    expect(ai.extractItems).toHaveBeenCalledTimes(3);
  });

  it("limits the demo user per IP", async () => {
    const { send } = await start();
    expect(await send("guest", photo, "image/png", "1.1.1.1")).toBe(200);
    expect(await send("guest", photo, "image/png", "1.1.1.1")).toBe(429);
    expect(await send("guest", photo, "image/png", "2.2.2.2")).toBe(200);
    expect(daily.reserveDailyAiCall).toHaveBeenLastCalledWith(true);
  });

  it("does not call the AI or use the hourly allowance when the daily cap is reached", async () => {
    const { send } = await start({ user: 1, demo: 1 });
    daily.reserveDailyAiCall.mockResolvedValueOnce(false);
    expect(await send()).toBe(429);
    expect(ai.extractItems).not.toHaveBeenCalled();
    expect(await send()).toBe(200);
  });
});
