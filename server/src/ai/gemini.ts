import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";
import { AiError } from "./errors.js";

export const MODEL = env.GEMINI_MODEL; // the one place the model name is read
export const AI_TIMEOUT_MS = 30_000; // total, including the retry
export const AI_ATTEMPT_TIMEOUT_MS = 12_000; // a stalled attempt is dropped early enough to retry
export const AI_RETRY_DELAY_MS = 500;
export const AI_OVERLOADED_DELAY_MS = 1_500; // after a 503, give the model time to recover
const MAX_ATTEMPTS = 2; // one retry
const MAX_OUTPUT_TOKENS = 8192;

const client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

type JsonRequest = { feature: string; prompt: string; image: Buffer; schema: Record<string, unknown> };

const withTimeout = async <T>(run: (signal: AbortSignal) => Promise<T>, ms: number): Promise<T> => {
  const controller = new AbortController();
  let timer: NodeJS.Timeout | undefined;
  const deadline = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      const error = new Error("AI call timed out");
      error.name = "AiTimeout";
      reject(error);
    }, ms);
  });
  try {
    return await Promise.race([run(controller.signal), deadline]);
  } finally {
    clearTimeout(timer);
  }
};

const statusOf = (err: unknown): number | undefined => {
  if (typeof err !== "object" || err === null) return undefined;
  const { status, statusCode } = err as { status?: unknown; statusCode?: unknown }; // SDK error classes differ
  const value = status ?? statusCode;
  return typeof value === "number" ? value : undefined;
};

// Timeouts, network failures, 408, 429 and server errors are worth one more try; other 4xx are not.
const isRetryable = (err: unknown): boolean => {
  const status = statusOf(err);
  return status === undefined || status === 408 || status === 429 || status >= 500;
};

const describe = (err: unknown): { status: number | undefined; name: string } => ({
  status: statusOf(err),
  name: err instanceof Error ? err.name : "unknown",
});

// The retry is ours, not the SDK's, so that a timeout is retried and there are never more than
// two requests. Both attempts fit inside one total deadline.
const withRetry = async <T>(feature: string, run: (signal: AbortSignal) => Promise<T>): Promise<T> => {
  const deadline = Date.now() + AI_TIMEOUT_MS;
  for (let attempt = 1; ; attempt += 1) {
    const attemptStarted = Date.now();
    try {
      return await withTimeout(run, Math.min(AI_ATTEMPT_TIMEOUT_MS, deadline - Date.now()));
    } catch (err) {
      const delay = statusOf(err) === 503 ? AI_OVERLOADED_DELAY_MS : AI_RETRY_DELAY_MS;
      const timeLeft = deadline - Date.now() > delay;
      if (attempt >= MAX_ATTEMPTS || !timeLeft || !isRetryable(err)) throw err;
      logger.warn("AI call retrying", { feature, attempt, ms: Date.now() - attemptStarted, ...describe(err) });
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
};

// One image + prompt in, schema-constrained JSON text out. The text is still untrusted.
export const generateJson = async ({ feature, prompt, image, schema }: JsonRequest): Promise<string> => {
  const started = Date.now();
  try {
    const interaction = await withRetry(feature, (signal) =>
      client.interactions.create(
        {
          model: MODEL,
          store: false, // nothing is kept on Google's side
          automatic_continuation: false, // one request per call: a cut-off reply is a failure
          input: [
            { type: "text", text: prompt },
            { type: "image", data: image.toString("base64"), mime_type: "image/jpeg", resolution: "ultra_high" }, // needed for receipts
          ],
          generation_config: { max_output_tokens: MAX_OUTPUT_TOKENS },
          response_format: { type: "text", mime_type: "application/json", schema },
        },
        { maxRetries: 0, signal }, // withRetry is the only retry
      ),
    );
    const usage = interaction.usage;
    logger.info("AI token usage", {
      feature,
      model: MODEL,
      input: usage?.total_input_tokens,
      output: usage?.total_output_tokens,
      thought: usage?.total_thought_tokens,
      status: interaction.status,
      ms: Date.now() - started,
    });
    if (!interaction.output_text) throw new Error("AI reply had no text");
    return interaction.output_text;
  } catch (err) {
    const { status, name } = describe(err);
    // Name and status only: provider messages never reach users, and may echo the request.
    logger.error("AI call failed", {
      feature,
      status,
      name,
      ms: Date.now() - started,
    });
    throw new AiError(status === 429 ? 429 : 502);
  }
};
