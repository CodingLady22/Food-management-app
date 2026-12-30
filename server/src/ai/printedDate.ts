import { parseIsoDay, toIsoDay } from "../utils/dates.js";

// Reads a numeric date printed on packaging, always day first. The model returns the raw text
// because it reads ambiguous dates month first. Anything else (month names, no year) is null,
// and the caller keeps the model's own date.
const SEPARATOR = String.raw`\s*[\/.\-]\s*`;
const DAY_MONTH_YEAR = new RegExp(String.raw`(?<!\d)(\d{1,2})${SEPARATOR}(\d{1,2})${SEPARATOR}(\d{4}|\d{2})(?!\d)`, "g");
// Spaces alone only count with a four-digit year, so lot numbers are less likely to look like dates.
const SPACED_DAY_MONTH_YEAR = /(?<!\d)(\d{1,2})\s+(\d{1,2})\s+(\d{4})(?!\d)/g;
const YEAR_MONTH_DAY = new RegExp(String.raw`(?<!\d)(\d{4})${SEPARATOR}(\d{1,2})${SEPARATOR}(\d{1,2})(?!\d)`, "g");
const MONTH_YEAR = new RegExp(String.raw`(?<![\d\/.\-])(\d{1,2})${SEPARATOR}(\d{4})(?!\d)`, "g");

const isoDay = (year: number, month: number, day: number): string | null => {
  const value = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return parseIsoDay(value) === null ? null : value;
};

const lastDayOfMonth = (year: number, month: number): string | null =>
  month >= 1 && month <= 12 ? toIsoDay(new Date(Date.UTC(year, month, 0))) : null;

const fullYear = (year: string): number => (year.length === 2 ? 2000 + Number(year) : Number(year));

export const parsePrintedDate = (text: string): string | null => {
  const dayFirst = (pattern: RegExp) =>
    [...text.matchAll(pattern)].map(([, d, m, y = ""]) => isoDay(fullYear(y), Number(m), Number(d)));
  const found = [
    ...dayFirst(DAY_MONTH_YEAR),
    ...dayFirst(SPACED_DAY_MONTH_YEAR),
    ...[...text.matchAll(YEAR_MONTH_DAY)].map(([, y, m, d]) => isoDay(Number(y), Number(m), Number(d))),
  ];
  // Month and year only means the end of that month. Full dates are removed first, so the tail of
  // "09 / 06 / 2027" is not read as June 2027.
  const rest = [DAY_MONTH_YEAR, SPACED_DAY_MONTH_YEAR, YEAR_MONTH_DAY].reduce((left, full) => left.replace(full, "|"), text);
  found.push(...[...rest.matchAll(MONTH_YEAR)].map(([, m, y]) => lastDayOfMonth(Number(y), Number(m))));
  // With several dates (production and best-before), the latest is the best-before.
  return found.filter((day): day is string => day !== null).sort().at(-1) ?? null;
};
