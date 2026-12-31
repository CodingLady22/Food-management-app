import { env } from "../config/env.js";
import { AiUsage } from "../models/AiUsage.js";
import { toIsoDay } from "../utils/dates.js";

const isDuplicateKey = (err: unknown): boolean =>
  typeof err === "object" && err !== null && "code" in err && err.code === 11000;

// Takes one call from today's allowance, before the AI is called. The cap check and the increment
// are a single update on one document, so parallel requests can't go over.
export const reserveDailyAiCall = async (isDemo: boolean, now: Date = new Date()): Promise<boolean> => {
  const _id = toIsoDay(now);
  await AiUsage.updateOne({ _id }, { $setOnInsert: { total: 0, demo: 0 } }, { upsert: true }).catch(
    (err: unknown) => {
      if (!isDuplicateKey(err)) throw err; // another request created today's document first
    },
  );
  const { modifiedCount } = await AiUsage.updateOne(
    {
      _id,
      total: { $lt: env.AI_TOTAL_DAILY_CAP },
      ...(isDemo ? { demo: { $lt: env.AI_DEMO_DAILY_CAP } } : {}),
    },
    { $inc: { total: 1, demo: isDemo ? 1 : 0 } },
  );
  return modifiedCount === 1;
};
