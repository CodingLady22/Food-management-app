import { afterEach, describe, expect, it, vi } from "vitest";
import { AI_TIMEOUT_MS, generateJson } from "./gemini.js";

const create = vi.hoisted(() => vi.fn());
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    interactions = { create };
  },
}));
vi.mock("../config/env.js", () => ({ env: { GEMINI_API_KEY: "test", GEMINI_MODEL: "test-model" } }));

const request = { feature: "test", prompt: "p", image: Buffer.from("x"), schema: {} };

describe("generateJson", () => {
  afterEach(() => {
    create.mockReset();
    vi.useRealTimers();
  });

  it("never lets Google store the request, and retries at most once", async () => {
    create.mockResolvedValue({ output_text: "{}" });
    await expect(generateJson(request)).resolves.toBe("{}");
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ store: false, model: "test-model", automatic_continuation: false }),
      expect.objectContaining({ maxRetries: 1 }),
    );
  });

  it("gives up after 30 seconds in total", async () => {
    vi.useFakeTimers();
    create.mockReturnValue(new Promise(() => {}));
    const result = expect(generateJson(request)).rejects.toMatchObject({ status: 502 });
    await vi.advanceTimersByTimeAsync(AI_TIMEOUT_MS);
    await result;
    expect(create.mock.calls[0]?.[1].signal.aborted).toBe(true);
  });

  it.each([
    [{ status: 429 }, 429],
    [{ statusCode: 429 }, 429],
    [{ status: 500 }, 502],
    [new Error("provider detail"), 502],
  ])("maps provider error %j to %i without its message", async (error, status) => {
    create.mockRejectedValue(error);
    await expect(generateJson(request)).rejects.toMatchObject({
      status,
      message: expect.not.stringContaining("provider detail"),
    });
  });
});
