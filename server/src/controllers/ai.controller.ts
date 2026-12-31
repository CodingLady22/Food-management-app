import type { Request, RequestHandler, Response } from "express";
import { extractItems } from "../ai/snapToAdd.js";
import { AI_LIMIT_MESSAGE, type HourlyAiLimiter } from "../middleware/aiLimiters.js";
import { reserveDailyAiCall } from "../services/aiUsage.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";
import { prepareImage } from "../utils/image.js";

// Runs after the upload, before any limit: an unusable file costs nothing.
export const readImage: RequestHandler = asyncHandler(async (req, res, next) => {
  if (!req.file) throw new HttpError(400, "Upload one image in the 'image' field");
  res.locals["image"] = await prepareImage(req.file.buffer);
  next();
});

export const snapToAdd =
  (hourly: HourlyAiLimiter) =>
  async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw new HttpError(401, "Not authenticated");
    if (!(await reserveDailyAiCall(req.user.isDemo))) {
      await hourly.refund(req);
      throw new HttpError(429, AI_LIMIT_MESSAGE);
    }
    // Safe cast: readImage ran earlier in the chain and stored a Buffer.
    res.json(await extractItems(res.locals["image"] as Buffer));
  };
