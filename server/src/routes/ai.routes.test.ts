import express from "express";
import { request } from "node:http";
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
const start = async (limits = { user: 2, demo: 1 }, uploadsPerHour = 60, inProgress = { perIp: 2, total: 6 }) => {
  const app = express();
  app.set("trust proxy", 1);
  app.use((req, _res, next) => {
    const id = req.get("x-user");
    req.isAuthenticated = (() => Boolean(id)) as typeof req.isAuthenticated;
    if (id) req.user = { id, userName: id, email: `${id}@x.test`, isDemo: id === "guest" };
    next();
  });
  app.use("/api/ai", createAiRouter(limits, uploadsPerHour, inProgress));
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

  // Holds the AI call open so uploads stay in progress until released.
  const holdAi = () => {
    const releases: (() => void)[] = [];
    ai.extractItems.mockImplementation(
      () => new Promise((resolve) => releases.push(() => resolve({ items: [], skippedCount: 0 }))),
    );
    const waitFor = (calls: number) => vi.waitFor(() => expect(releases).toHaveLength(calls));
    return { releases, waitFor };
  };

  // Starts an upload and leaves it unfinished, so the test can drop the connection.
  const openUpload = (url: string) => {
    const req = request(url, {
      method: "POST",
      headers: { "x-user": "ann", "x-forwarded-for": "1.1.1.1", "content-type": "multipart/form-data; boundary=x" },
    });
    req.on("error", () => {});
    req.write('--x\r\nContent-Disposition: form-data; name="image"; filename="a.png"\r\nContent-Type: image/png\r\n\r\nabc');
    return req;
  };

  it("answers a malformed multipart body with 400", async () => {
    const { url } = await start();
    const headers = { "x-user": "ann", "content-type": "multipart/form-data" }; // no boundary
    expect((await fetch(url, { method: "POST", headers, body: "junk" })).status).toBe(400);
  });

  it("caps uploads in progress per IP and overall, and frees the slot on success", async () => {
    const { send } = await start({ user: 10, demo: 5 }, 60, { perIp: 1, total: 2 });
    const { releases, waitFor } = holdAi();
    const first = send("ann", photo, "image/png", "1.1.1.1");
    await waitFor(1);
    expect(await send("ann", photo, "image/png", "1.1.1.1")).toBe(429);
    const second = send("bob", photo, "image/png", "2.2.2.2");
    await waitFor(2);
    expect(await send("cat", photo, "image/png", "3.3.3.3")).toBe(503);
    releases.forEach((release) => release());
    expect(await Promise.all([first, second])).toEqual([200, 200]);
    ai.extractItems.mockResolvedValue({ items: [], skippedCount: 0 });
    expect(await send("ann", photo, "image/png", "1.1.1.1")).toBe(200);
  });

  it("frees the slot when the upload fails", async () => {
    const { send } = await start({ user: 10, demo: 5 }, 60, { perIp: 1, total: 1 });
    expect(await send("ann", Buffer.from("hello"), "text/plain")).toBe(415);
    expect(await send("ann", Buffer.from("not really a png"))).toBe(400);
    ai.extractItems.mockRejectedValueOnce(new Error("boom"));
    expect(await send()).toBe(500);
    expect(await send()).toBe(200);
  });

  it("frees the slot when the client disconnects mid-upload", async () => {
    const { url, send } = await start({ user: 10, demo: 5 }, 60, { perIp: 1, total: 1 });
    const half = openUpload(url);
    await vi.waitFor(async () => expect(await send()).toBe(429));
    half.destroy();
    await vi.waitFor(async () => expect(await send()).toBe(200));
  });

  it("frees the slot when the client disconnects while the AI is working", async () => {
    const { url, send } = await start({ user: 10, demo: 5 }, 60, { perIp: 1, total: 1 });
    const { releases, waitFor } = holdAi();
    const abort = new AbortController();
    const body = new FormData();
    body.append("image", new Blob([new Uint8Array(photo)], { type: "image/png" }), "photo");
    const abandoned = fetch(url, { method: "POST", body, headers: { "x-user": "ann" }, signal: abort.signal });
    await waitFor(1);
    abort.abort();
    await expect(abandoned).rejects.toThrow();
    await vi.waitFor(async () => expect(await send("bob", Buffer.from("x"), "text/plain")).toBe(415));
    releases.forEach((release) => release());
  });
});
