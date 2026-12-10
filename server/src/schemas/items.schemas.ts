import { z } from "zod";
import { dateRuleIssues, parseIsoDay } from "../utils/dates.js";

export const MAX_BULK_ITEMS = 50;
export const EXPIRY_REQUIRED_MESSAGE = "Choose an expiry date or 'No expiry date'";

// "YYYY-MM-DD" → UTC-midnight Date. `requiredMessage` is shown for a missing key or an empty string.
const isoDay = (requiredMessage: string) =>
  z
    .string({ error: (issue) => (issue.input === undefined ? requiredMessage : "Enter a valid date (YYYY-MM-DD)") })
    .trim()
    .min(1, requiredMessage)
    .transform((value, ctx) => {
      const parsed = parseIsoDay(value);
      if (!parsed) {
        ctx.issues.push({ code: "custom", message: "Enter a valid date (YYYY-MM-DD)", input: value });
        return z.NEVER;
      }
      return parsed;
    });

// Expiry is required: a date, or an explicit null meaning "No expiry date". A missing key or
// an empty string is a 400 — the client has to make the choice, never us by default.
const expiry = z.nullable(isoDay(EXPIRY_REQUIRED_MESSAGE));

// Purchase date is optional; missing and null both mean "not recorded".
const purchaseDate = z
  .nullish(isoDay("Enter a valid date (YYYY-MM-DD)"))
  .transform((value) => value ?? null);

// `user` and `source` are deliberately absent: unknown keys are stripped, so a client can never
// choose the owner or the source. The server sets both.
const itemFields = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be at most 100 characters"),
  quantity: z
    .number({ error: "Quantity must be a number" })
    .min(0, "Quantity cannot be negative")
    .max(1_000_000, "Quantity is too large"),
  // Lowercased so "KG" and "kg" are one unit; keep the client datalist in sync with the Snap-to-Add enum.
  unit: z.string().trim().toLowerCase().max(30, "Unit must be at most 30 characters").default(""),
  purchaseDate,
  expiry,
});

// Date rules for create/bulk run at parse time against today. (Update runs the same rules in the
// service instead, because it needs the stored item to know which dates changed.)
const withDateRules = <T extends z.ZodType<{ purchaseDate: Date | null; expiry: Date | null }>>(schema: T) =>
  schema.superRefine((value, ctx) => {
    for (const issue of dateRuleIssues(value)) {
      ctx.addIssue({ code: "custom", path: [issue.path], message: issue.message });
    }
  });

export const createItemSchema = withDateRules(itemFields);

// PUT replaces every editable field, so the body has the same shape as create.
// Date rules are applied in the service, only to dates that changed.
export const updateItemSchema = itemFields;

export const bulkItemsSchema = z.object({
  items: z
    .array(createItemSchema)
    .min(1, "Add at least one item")
    .max(MAX_BULK_ITEMS, `You can add at most ${MAX_BULK_ITEMS} items at once`),
});

export type ItemInput = z.infer<typeof updateItemSchema>;
export type BulkItemsInput = z.infer<typeof bulkItemsSchema>;
