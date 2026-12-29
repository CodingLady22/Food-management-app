import type { Request, RequestHandler } from "express";
import { ipKeyGenerator, MemoryStore, rateLimit } from "express-rate-limit";

export const AI_LIMIT_MESSAGE = "AI limit reached. Try again later.";
export const HOURLY_AI_LIMITS = { user: 10, demo: 5 };

// Real users are counted per account. Demo visitors share one account, so they are counted per IP
// (relies on app.set("trust proxy", 1)). requireAuth runs first, so req.user is set.
const keyOf = (req: Request): string =>
  req.user && !req.user.isDemo ? `user:${req.user.id}` : `demo:${ipKeyGenerator(req.ip ?? "")}`;

export const UPLOADS_PER_HOUR = 60;

// Throttles uploads per IP before any file is read, so image processing can't be used to tie up
// the server. Unlike the AI limits, every request counts, rejected files included.
export const createUploadLimiter = (limit: number = UPLOADS_PER_HOUR): RequestHandler =>
  rateLimit({
    windowMs: 60 * 60 * 1000,
    limit,
    keyGenerator: (req): string => ipKeyGenerator(req.ip ?? ""),
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Too many uploads. Please try again later." },
  });

export type HourlyAiLimiter = {
  limiter: RequestHandler;
  refund: (req: Request) => Promise<void>; // for a request that was counted but never reached the AI
};

// In memory (single instance, resets on restart). One limiter instance is shared by every AI
// route, and it sits after upload validation so rejected files use no allowance.
export const createHourlyAiLimiter = (limits: typeof HOURLY_AI_LIMITS = HOURLY_AI_LIMITS): HourlyAiLimiter => {
  const store = new MemoryStore();
  const limiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: (req): number => (req.user?.isDemo ? limits.demo : limits.user),
    keyGenerator: keyOf,
    store,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: AI_LIMIT_MESSAGE },
  });
  return { limiter, refund: async (req) => store.decrement(keyOf(req)) };
};
