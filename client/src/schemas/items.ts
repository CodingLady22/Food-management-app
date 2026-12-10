import { z } from "zod";
import type { ItemRequest } from "../types/api";

// Client-side checks are only the cheap ones: name, quantity > 0, and "a date or No expiry date".
// The date rules (tomorrow or later, purchase vs expiry) belong to the server and come back as fields[].
// Keep in sync with the Snap-to-Add unit enum in library-docs.md (feature 07).
export const UNIT_SUGGESTIONS = ["pcs", "g", "kg", "ml", "l", "pack"] as const;

export const EXPIRY_REQUIRED_MESSAGE = "Choose an expiry date or 'No expiry date'";

export const itemFormSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(100, "Name must be at most 100 characters"),
    quantity: z
      .string()
      .trim()
      .min(1, "Enter a quantity")
      .transform(Number) // NaN (e.g. "1e") fails the number check below with the friendly message
      .pipe(z.number({ error: "Quantity must be a number" }).gt(0, "Quantity must be more than 0").max(1_000_000, "Quantity is too large")),
    unit: z.string().trim().max(30, "Unit must be at most 30 characters"),
    purchaseDate: z.string(),
    expiry: z.string(),
    noExpiry: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (!value.noExpiry && value.expiry === "") ctx.addIssue({ code: "custom", path: ["expiry"], message: EXPIRY_REQUIRED_MESSAGE });
  })
  // `expiry` is always sent explicitly (a missing key is a 400); purchaseDate null = not recorded.
  .transform(
    (value): ItemRequest => ({
      name: value.name,
      quantity: value.quantity,
      unit: value.unit,
      purchaseDate: value.purchaseDate === "" ? null : value.purchaseDate,
      expiry: value.noExpiry ? null : value.expiry,
    }),
  );

export type ItemFormValues = z.input<typeof itemFormSchema>;
