// Shared API types. Copied verbatim to client/src/types/api.ts — change both in the same commit.
export type HealthResponse = { ok: true };
export type ApiError = { error: string; fields?: { field: string; message: string }[] };

// Auth. PublicUser is what every auth endpoint returns and what req.user holds — never the password hash. isDemo is set server-side so the client never hardcodes the Guest email.
export type PublicUser = { id: string; userName: string; email: string; isDemo: boolean };
export type SignupRequest = { userName: string; email: string; password: string; confirmPassword: string };
export type LoginRequest = { email: string; password: string };
export type AuthResponse = { user: PublicUser };

// Items. Dates are YYYY-MM-DD strings (UTC calendar days). expiry null = "No expiry date" and
// daysLeft null with it. daysLeft is computed on the server only; <= 0 means expired.
export type ItemSource = "manual" | "ai";
export type ItemDto = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  purchaseDate: string | null;
  expiry: string | null;
  daysLeft: number | null;
  source: ItemSource;
};
// Create / update body. expiry is required: a date or explicit null. purchaseDate may be omitted.
export type ItemRequest = {
  name: string;
  quantity: number;
  unit?: string;
  purchaseDate?: string | null;
  expiry: string | null;
};
export type BulkItemsRequest = { items: ItemRequest[] };
export type ItemsResponse = { items: ItemDto[]; expiringSoonCount: number };
export type ExpiringItemsResponse = { items: ItemDto[] };
export type ItemResponse = { item: ItemDto };
export type BulkItemsResponse = { items: ItemDto[] };

// Snap-to-Add. Drafts for the user to review: nothing is saved until POST /api/items/bulk, which
// ignores confidence and expiryEstimated. confidence is about identification, not the expiry date.
// expiryEstimated is false only when the date was read from the packaging (true for a null expiry).
export type ItemUnit = "pcs" | "g" | "kg" | "ml" | "l" | "pack";
export type Confidence = "high" | "medium" | "low";
export type ExtractedItem = {
  name: string;
  quantity: number;
  unit: ItemUnit;
  expiry: string | null;
  expiryEstimated: boolean;
  confidence: Confidence;
};
// skippedCount: rows the AI returned that were unreadable (or over the 50-row limit) and were dropped.
export type SnapToAddResponse = { items: ExtractedItem[]; skippedCount: number };
