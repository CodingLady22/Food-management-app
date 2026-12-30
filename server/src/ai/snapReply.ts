import { z } from "zod";
import type { ExtractedItem, SnapToAddResponse } from "../types/api.js";
import { parseIsoDay } from "../utils/dates.js";
import { logger } from "../utils/logger.js";
import { AiError } from "./errors.js";
import { parsePrintedDate } from "./printedDate.js";

export const MAX_EXTRACTED_ITEMS = 50; // matches the bulk-save limit
const UNITS = ["pcs", "g", "kg", "ml", "l", "pack"] as const; // keep in sync with the client datalist
const CONFIDENCE = ["high", "medium", "low"] as const;

// What Gemini is asked for. Best-effort on its side; the Zod schema below is the real gate.
export const snapJsonSchema = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          quantity: { type: "number" },
          unit: { type: "string", enum: [...UNITS] },
          lineText: { type: ["string", "null"] },
          printedDate: { type: ["string", "null"] },
          expiry: { type: ["string", "null"] },
          expiryEstimated: { type: "boolean" },
          confidence: { type: "string", enum: [...CONFIDENCE] },
        },
        required: ["name", "quantity", "unit", "lineText", "printedDate", "expiry", "expiryEstimated", "confidence"],
      },
    },
  },
  required: ["items"],
};

// Past dates are valid here: a printed date is returned as read. An impossible date fails the row;
// it must never become null, which would mean "No expiry date".
const rowSchema = z.object({
  name: z.string().trim().min(1).max(100),
  quantity: z.number().positive().max(1_000_000),
  unit: z.string().trim().toLowerCase().pipe(z.enum(UNITS)),
  lineText: z.string().max(200).nullable(), // internal: what rows are merged on
  printedDate: z.string().max(200).nullable(), // internal: parsed here, day first
  expiry: z.string().refine((value) => parseIsoDay(value) !== null).nullable(),
  expiryEstimated: z.boolean(),
  confidence: z.enum(CONFIDENCE),
});

const envelopeSchema = z.object({ items: z.array(z.unknown()) });

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    logger.warn("AI reply rejected", { reason: "invalid JSON" });
    throw new AiError();
  }
};

type Row = z.infer<typeof rowSchema>;

// A printed date the server can read replaces the model's own reading of it.
const toItem = ({ lineText: _lineText, printedDate, ...item }: Row): ExtractedItem => {
  const printed = printedDate === null ? null : parsePrintedDate(printedDate);
  if (printed !== null) return { ...item, expiry: printed, expiryEstimated: false };
  // "No expiry date" is always the AI's judgement, never something read off the packaging.
  return { ...item, expiryEstimated: item.expiry === null || item.expiryEstimated };
};

// Rows are the same item only if the receipt line, the name and the unit all match: a generic line
// such as a department name can cover different products, and 600 g can't be added to 0.4 kg.
const mergeKey = ({ lineText, name, unit }: Row): string | null => {
  const line = lineText?.replace(/\s+/g, " ").trim().toUpperCase();
  return line ? JSON.stringify([line, name.toUpperCase(), unit]) : null;
};

// Repeats of a line add up, keep the earliest date and the lower confidence.
const merge = (first: ExtractedItem, next: ExtractedItem): ExtractedItem => {
  const earlier = next.expiry !== null && (first.expiry === null || next.expiry < first.expiry) ? next : first;
  const lower = CONFIDENCE.indexOf(next.confidence) > CONFIDENCE.indexOf(first.confidence) ? next : first;
  return {
    ...first,
    quantity: first.quantity + next.quantity,
    expiry: earlier.expiry,
    expiryEstimated: earlier.expiryEstimated,
    confidence: lower.confidence,
  };
};

// Validates row by row: bad rows are dropped and counted, never repaired. Only field names are
// logged, never a row's contents.
export const parseSnapReply = (text: string): SnapToAddResponse => {
  const envelope = envelopeSchema.safeParse(parseJson(text));
  if (!envelope.success) {
    logger.warn("AI reply rejected", { reason: "no item list" });
    throw new AiError();
  }

  // Repeated receipt lines become one item. Rows without line text are never merged.
  const merged = new Map<string | number, ExtractedItem>();
  let invalid = 0;
  envelope.data.items.forEach((raw, row) => {
    const result = rowSchema.safeParse(raw);
    if (!result.success) {
      const fields = [...new Set(result.error.issues.map((i) => i.path.join(".") || "row"))];
      logger.warn("AI row skipped", { row, fields });
      invalid += 1;
      return;
    }
    const key = mergeKey(result.data) ?? row;
    const item = toItem(result.data);
    const first = merged.get(key);
    merged.set(key, first ? merge(first, item) : item);
  });

  const received = envelope.data.items.length;
  if (received > 0 && invalid === received) {
    logger.warn("AI reply rejected", { reason: "every row invalid", received });
    throw new AiError();
  }
  const items = [...merged.values()].slice(0, MAX_EXTRACTED_ITEMS);
  const extra = merged.size - items.length;
  if (extra > 0) logger.warn("AI rows over the limit", { extra });
  return { items, skippedCount: invalid + extra };
};
