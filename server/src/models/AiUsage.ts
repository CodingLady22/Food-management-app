import { Schema, model } from "mongoose";

// One small document per UTC day (_id = "YYYY-MM-DD"), so daily AI caps survive restarts.
export type IAiUsage = { _id: string; total: number; demo: number };

const aiUsageSchema = new Schema<IAiUsage>(
  {
    _id: { type: String, required: true },
    total: { type: Number, required: true },
    demo: { type: Number, required: true },
  },
  { versionKey: false },
);

export const AiUsage = model<IAiUsage>("AiUsage", aiUsageSchema);
