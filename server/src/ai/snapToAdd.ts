import type { SnapToAddResponse } from "../types/api.js";
import { toIsoDay } from "../utils/dates.js";
import { generateJson } from "./gemini.js";
import { snapToAddPrompt } from "./prompts.js";
import { parseSnapReply, snapJsonSchema } from "./snapReply.js";

export const extractItems = async (image: Buffer): Promise<SnapToAddResponse> =>
  parseSnapReply(
    await generateJson({
      feature: "snap-to-add",
      prompt: snapToAddPrompt(toIsoDay(new Date())),
      image,
      schema: snapJsonSchema,
    }),
  );
