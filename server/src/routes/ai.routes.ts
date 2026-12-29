import { Router } from "express";
import { readImage, snapToAdd } from "../controllers/ai.controller.js";
import { createHourlyAiLimiter, HOURLY_AI_LIMITS } from "../middleware/aiLimiters.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { aiImageUpload } from "../middleware/upload.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const createAiRouter = (limits: typeof HOURLY_AI_LIMITS = HOURLY_AI_LIMITS): Router => {
  const router = Router();
  const hourly = createHourlyAiLimiter(limits); // shared by all AI routes

  // Order matters: authenticate before reading the upload, validate before counting.
  router.post("/snap-to-add", requireAuth, aiImageUpload, readImage, hourly.limiter, asyncHandler(snapToAdd(hourly)));

  return router;
};

export const aiRoutes = createAiRouter();
