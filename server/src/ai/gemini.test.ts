import { afterEach, describe, expect, it, vi } from "vitest";
import { AI_ATTEMPT_TIMEOUT_MS, AI_OVERLOADED_DELAY_MS, AI_RETRY_DELAY_MS, AI_TIMEOUT_MS, generateJson } from "./gemini.js";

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

  it("never lets Google store the request, and leaves retrying to us", async () => {
    create.mockResolvedValue({ output_text: "{}" });
    await expect(generateJson(request)).resolves.toBe("{}");
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ store: false, model: "test-model", automatic_continuation: false }),
      expect.objectContaining({ maxRetries: 0 }),
    );
  });

  it("sends the image at the highest resolution", async () => {
    create.mockResolvedValue({ output_text: "{}" });
    await generateJson(request);
    expect(create.mock.calls[0]?.[0].input[1]).toMatchObject({ type: "image", resolution: "ultra_high" });
  });

  it("waits longer before retrying a 503", async () => {
    vi.useFakeTimers();
    create.mockRejectedValueOnce({ status: 503 }).mockResolvedValueOnce({ output_text: "{}" });
    const result = generateJson(request);
    await vi.advanceTimersByTimeAsync(AI_OVERLOADED_DELAY_MS - 1);
    expect(create).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toBe("{}");
    expect(AI_OVERLOADED_DELAY_MS).toBeGreaterThanOrEqual(1_000);
    expect(2 * AI_ATTEMPT_TIMEOUT_MS + AI_OVERLOADED_DELAY_MS).toBeLessThanOrEqual(AI_TIMEOUT_MS);
  });

  const stalled = (): Promise<never> => new Promise(() => {});
  const signalOf = (call: number): AbortSignal => create.mock.calls[call]?.[1].signal;

  it("drops a stalled attempt at 12 seconds and succeeds on the retry", async () => {
    vi.useFakeTimers();
    create.mockImplementationOnce(stalled).mockResolvedValueOnce({ output_text: "{}" });
    const result = generateJson(request);
    await vi.advanceTimersByTimeAsync(AI_ATTEMPT_TIMEOUT_MS + AI_RETRY_DELAY_MS);
    await expect(result).resolves.toBe("{}");
    expect(create).toHaveBeenCalledTimes(2);
    expect(signalOf(0).aborted).toBe(true);
    expect(signalOf(1).aborted).toBe(false);
  });

  it("gives up after two stalled attempts, inside 30 seconds", async () => {
    vi.useFakeTimers();
    create.mockImplementation(stalled);
    const total = 2 * AI_ATTEMPT_TIMEOUT_MS + AI_RETRY_DELAY_MS;
    expect(total).toBeLessThanOrEqual(AI_TIMEOUT_MS);
    const result = expect(generateJson(request)).rejects.toMatchObject({ status: 502 });
    await vi.advanceTimersByTimeAsync(total);
    await result;
    expect(create).toHaveBeenCalledTimes(2);
  });

  it.each([
    [429, 2],
    [503, 2],
    [400, 1],
  ])("makes the right number of requests for a %i", async (status, requests) => {
    vi.useFakeTimers();
    create.mockRejectedValue({ status });
    const result = expect(generateJson(request)).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(AI_OVERLOADED_DELAY_MS);
    await result;
    expect(create).toHaveBeenCalledTimes(requests);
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
