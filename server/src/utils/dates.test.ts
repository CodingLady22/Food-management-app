import { describe, expect, it } from "vitest";
import { dateRuleIssues, daysLeft, isExpiringSoon, parseIsoDay } from "./dates.js";

const now = new Date("2026-12-10T15:30:00.000Z"); // mid-afternoon: time of day must not matter
const day = (s: string): Date => new Date(`${s}T00:00:00.000Z`);

describe("daysLeft", () => {
  it.each([
    ["2026-12-10", 0],
    ["2026-12-11", 1],
    ["2026-12-17", 7],
    ["2026-12-18", 8],
    ["2026-12-09", -1],
    ["2027-01-10", 31],
  ])("expiry %s → %i", (expiry, expected) => {
    expect(daysLeft(day(expiry), now)).toBe(expected);
  });

  it("ignores the time of day on both sides", () => {
    expect(daysLeft(new Date("2026-12-11T23:59:59.000Z"), new Date("2026-12-10T00:00:01.000Z"))).toBe(1);
  });

  it("returns null when there is no expiry", () => {
    expect(daysLeft(null, now)).toBeNull();
  });
});

describe("isExpiringSoon", () => {
  it.each([
    [1, true],
    [7, true],
    [0, false], // expired
    [-3, false],
    [8, false],
    [null, false], // no expiry is never expiring
  ])("daysLeft %s → %s", (days, expected) => {
    expect(isExpiringSoon(days)).toBe(expected);
  });
});

describe("parseIsoDay", () => {
  it("parses a valid day to UTC midnight", () => {
    expect(parseIsoDay("2026-12-10")?.toISOString()).toBe("2026-12-10T00:00:00.000Z");
  });
  it.each(["", "2026-2-3", "2026-02-30", "2026-13-01", "10/12/2026", "2026-12-10T00:00:00Z", "not a date"])(
    "rejects %j",
    (s) => {
      expect(parseIsoDay(s)).toBeNull();
    },
  );
});

describe("dateRuleIssues", () => {
  const issues = (purchaseDate: string | null, expiry: string | null, changed?: { purchaseDate: boolean; expiry: boolean }) =>
    dateRuleIssues(
      { purchaseDate: purchaseDate ? day(purchaseDate) : null, expiry: expiry ? day(expiry) : null },
      now,
      changed,
    ).map((i) => `${i.path}: ${i.message}`);

  it("accepts expiry tomorrow, purchase today, and no dates at all", () => {
    expect(issues("2026-12-10", "2026-12-11")).toEqual([]);
    expect(issues(null, null)).toEqual([]);
  });

  it("rejects expiry today or in the past", () => {
    expect(issues(null, "2026-12-10")).toEqual(["expiry: Expiry date must be tomorrow or later"]);
    expect(issues(null, "2026-12-01")).toEqual(["expiry: Expiry date must be tomorrow or later"]);
  });

  it("allows a purchase date up to today + 1 day, no further", () => {
    expect(issues("2026-12-11", null)).toEqual([]);
    expect(issues("2026-12-12", null)).toEqual(["purchaseDate: Purchase date cannot be in the future"]);
  });

  it("rejects expiry before purchase, allows equal", () => {
    expect(issues("2026-12-09", "2026-12-12")).toEqual([]);
    expect(issues("2026-12-11", "2026-12-11")).toEqual([]);
    expect(issues("2026-12-11", "2026-12-12")).toEqual([]);
    expect(issues("2026-12-11", "2026-12-10", { purchaseDate: true, expiry: false })).toEqual([
      "expiry: Expiry date cannot be before the purchase date",
    ]);
  });

  describe("on update, only changed dates are checked", () => {
    const none = { purchaseDate: false, expiry: false };
    it("ignores an unchanged past expiry", () => {
      expect(issues("2026-11-01", "2026-12-01", none)).toEqual([]);
    });
    it("checks a changed expiry but not an unchanged purchase date", () => {
      expect(issues("2026-12-12", "2026-12-20", { purchaseDate: false, expiry: true })).toEqual([]);
      expect(issues(null, "2026-12-01", { purchaseDate: false, expiry: true })).toEqual([
        "expiry: Expiry date must be tomorrow or later",
      ]);
    });
    it("still compares against the other date when only one changed", () => {
      expect(issues("2026-12-09", "2026-12-01", { purchaseDate: true, expiry: false })).toEqual([
        "expiry: Expiry date cannot be before the purchase date",
      ]);
    });
  });
});
