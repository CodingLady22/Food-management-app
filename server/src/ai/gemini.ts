import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";
import { AiError } from "./errors.js";

export const MODEL = env.GEMINI_MODEL; // the one place the model name is read
export const AI_TIMEOUT_MS = 30_000; // total, including the retry
const MAX_RETRIES = 1;
const MAX_OUTPUT_TOKENS = 8192;

const client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

type JsonRequest = { feature: string; prompt: string; image: Buffer; schema: Record<string, unknown> };

// The SDK's own timeout applies per attempt, so one deadline is raced against the whole call.
const withDeadline = async <T>(run: (signal: AbortSignal) => Promise<T>): Promise<T> => {
  const controller = new AbortController();
  let timer: NodeJS.Timeout | undefined;
  const deadline = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error("AI call timed out"));
    }, AI_TIMEOUT_MS);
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

// One image + prompt in, schema-constrained JSON text out. The text is still untrusted.
export const generateJson = async ({ feature, prompt, image, schema }: JsonRequest): Promise<string> => {
  const started = Date.now();
  try {
    const interaction = await withDeadline((signal) =>
      client.interactions.create(
        {
          model: MODEL,
          store: false, // nothing is kept on Google's side
          automatic_continuation: false, // one request per call: a cut-off reply is a failure
          input: [
            { type: "text", text: prompt },
            { type: "image", data: image.toString("base64"), mime_type: "image/jpeg" },
          ],
          generation_config: { max_output_tokens: MAX_OUTPUT_TOKENS },
          response_format: { type: "text", mime_type: "application/json", schema },
        },
        { maxRetries: MAX_RETRIES, signal },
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
    const status = statusOf(err);
    // Name and status only: provider messages never reach users, and may echo the request.
    logger.error("AI call failed", {
      feature,
      status,
      name: err instanceof Error ? err.name : "unknown",
      ms: Date.now() - started,
    });
    throw new AiError(status === 429 ? 429 : 502);
  }
};
