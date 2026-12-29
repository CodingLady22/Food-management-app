import { afterEach, describe, expect, it, vi } from "vitest";
import { logger } from "../utils/logger.js";
import { parseSnapReply } from "./snapReply.js";

const row = { name: "Milk", quantity: 1, unit: "l", expiry: "2030-01-05", expiryEstimated: false, confidence: "high" };
const reply = (...items: unknown[]): string => JSON.stringify({ items });

describe("parseSnapReply", () => {
  afterEach(() => vi.restoreAllMocks());

  it("returns valid rows and strips unknown keys", () => {
    expect(parseSnapReply(reply({ ...row, user: "x" }))).toEqual({ items: [row], skippedCount: 0 });
  });

  it("treats an empty list as success (a photo with no food)", () => {
    expect(parseSnapReply(reply())).toEqual({ items: [], skippedCount: 0 });
  });

  it("keeps a past printed date as read", () => {
    expect(parseSnapReply(reply({ ...row, expiry: "2020-01-01" })).items[0]?.expiry).toBe("2020-01-01");
  });

  it("marks a null expiry as estimated", () => {
    const [item] = parseSnapReply(reply({ ...row, expiry: null, expiryEstimated: false })).items;
    expect(item).toMatchObject({ expiry: null, expiryEstimated: true });
  });

  // null means "No expiry date", so a bad date must never be turned into one.
  it.each(["2027-02-30", "05/01/2030", "soon", "", "null", 20300105, undefined])(
    "drops the whole row when expiry is %j instead of turning it into null",
    (expiry) => {
      const result = parseSnapReply(reply(row, { ...row, name: "Bad", expiry }));
      expect(result).toEqual({ items: [row], skippedCount: 1 });
    },
  );

  it.each([{ quantity: 0 }, { quantity: "2" }, { unit: "tins" }, { name: "  " }, { confidence: "sure" }])(
    "drops a row with %j without repairing it",
    (bad) => {
      expect(parseSnapReply(reply(row, { ...row, ...bad }))).toEqual({ items: [row], skippedCount: 1 });
    },
  );

  it("logs the failing field of a skipped row, never its contents", () => {
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => {});
    parseSnapReply(reply(row, { ...row, name: "Secret pudding", quantity: -1 }));
    expect(warn).toHaveBeenCalledWith("AI row skipped", { row: 1, fields: ["quantity"] });
    expect(JSON.stringify(warn.mock.calls)).not.toContain("Secret pudding");
  });

  it("keeps 50 rows and counts the rest as skipped", () => {
    const result = parseSnapReply(reply(...Array.from({ length: 53 }, () => row)));
    expect(result.items).toHaveLength(50);
    expect(result.skippedCount).toBe(3);
  });

  it.each(["not json", "[]", "{}", '{"items":"milk"}', reply({}, { ...row, quantity: 0 })])(
    "throws a 502 for the unusable reply %j",
    (text) => {
      expect(() => parseSnapReply(text)).toThrow(expect.objectContaining({ status: 502 }));
    },
  );
});
