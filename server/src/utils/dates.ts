// All inventory date math lives here, in one place. Dates are calendar days in UTC:
// stored as UTC midnight, compared at day granularity, never as timestamps.
const DAY_MS = 86_400_000;

export const EXPIRING_SOON_DAYS = 7;

export const startOfUtcDay = (d: Date): Date =>
  new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));

export const toIsoDay = (d: Date): string => d.toISOString().slice(0, 10);

// Strict YYYY-MM-DD → UTC midnight. Returns null for anything else, including impossible
// dates like 2026-02-30 (Date would silently roll those over).
export const parseIsoDay = (s: string): Date | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) || toIsoDay(d) !== s ? null : d;
};

// Whole days from today to expiry. null = no expiry date. Expired means <= 0.
export const daysLeft = (expiry: Date | null, now: Date = new Date()): number | null =>
  expiry === null ? null : Math.round((startOfUtcDay(expiry).getTime() - startOfUtcDay(now).getTime()) / DAY_MS);

export const isExpiringSoon = (days: number | null): boolean =>
  days !== null && days > 0 && days <= EXPIRING_SOON_DAYS;

export type DateRuleIssue = { path: "purchaseDate" | "expiry"; message: string };

type ItemDates = { purchaseDate: Date | null; expiry: Date | null };
type Changed = { purchaseDate: boolean; expiry: boolean };

// Item date rules, shared by create/bulk (schema) and update (service):
//  - purchase date: not after today + 1 day (the slack covers timezone offsets)
//  - expiry: tomorrow or later (an item expiring today should be used up, not stored)
//  - expiry: not before the purchase date
// On update, `changed` limits the checks to dates the user actually changed, so an
// untouched past expiry sent back with the form never blocks an edit.
export const dateRuleIssues = (
  dates: ItemDates,
  now: Date = new Date(),
  changed: Changed = { purchaseDate: true, expiry: true },
): DateRuleIssue[] => {
  const issues: DateRuleIssue[] = [];
  const today = startOfUtcDay(now).getTime();
  const { purchaseDate, expiry } = dates;

  if (changed.purchaseDate && purchaseDate && purchaseDate.getTime() > today + DAY_MS) {
    issues.push({ path: "purchaseDate", message: "Purchase date cannot be in the future" });
  }
  if (changed.expiry && expiry && expiry.getTime() <= today) {
    issues.push({ path: "expiry", message: "Expiry date must be tomorrow or later" });
  }
  if ((changed.purchaseDate || changed.expiry) && purchaseDate && expiry && expiry.getTime() < purchaseDate.getTime()) {
    // Report it on the field the user actually edited, so a form highlights the right input.
    // If both changed (or on create), it goes on expiry.
    if (changed.purchaseDate && !changed.expiry) {
      issues.push({ path: "purchaseDate", message: "Purchase date cannot be after the expiry date" });
    } else {
      issues.push({ path: "expiry", message: "Expiry date cannot be before the purchase date" });
    }
  }
  return issues;
};

// Same calendar day, treating null and undefined (a legacy document with no date field) as "no date".
export const sameDay = (a: Date | null | undefined, b: Date | null | undefined): boolean => {
  const x = a ?? null;
  const y = b ?? null;
  return x === null || y === null ? x === y : x.getTime() === y.getTime();
};
