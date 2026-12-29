import { Router } from "express";
import { readImage, snapToAdd } from "../controllers/ai.controller.js";
import { createHourlyAiLimiter, createUploadLimiter, HOURLY_AI_LIMITS, UPLOADS_PER_HOUR } from "../middleware/aiLimiters.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { aiImageUpload } from "../middleware/upload.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const createAiRouter = (
  limits: typeof HOURLY_AI_LIMITS = HOURLY_AI_LIMITS,
  uploadsPerHour: number = UPLOADS_PER_HOUR,
): Router => {
  const router = Router();
  const hourly = createHourlyAiLimiter(limits); // shared by all AI routes

  const uploads = createUploadLimiter(uploadsPerHour); // also shared

  // Order matters: authenticate and throttle before reading the upload, validate before counting.
  router.post(
    "/snap-to-add",
    requireAuth,
    uploads,
    aiImageUpload,
    readImage,
    hourly.limiter,
    asyncHandler(snapToAdd(hourly)),
  );

  return router;
};

export const aiRoutes = createAiRouter();
