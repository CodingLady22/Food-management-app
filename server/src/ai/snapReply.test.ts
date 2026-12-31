import { afterEach, describe, expect, it, vi } from "vitest";
import { logger } from "../utils/logger.js";
import { parseSnapReply } from "./snapReply.js";

const row = { name: "Milk", quantity: 1, unit: "l", expiry: "2030-01-05", expiryEstimated: false, confidence: "high" };
// What Gemini sends: the item plus the two internal raw-text fields.
const raw = { lineText: null, printedDate: null };
const reply = (...items: object[]): string => JSON.stringify({ items: items.map((item) => ({ ...raw, ...item })) });
const line = (lineText: string, extra: object = {}): object => ({ ...row, lineText, ...extra });

describe("parseSnapReply", () => {
  afterEach(() => vi.restoreAllMocks());

  it("returns valid rows without unknown or internal keys", () => {
    expect(parseSnapReply(reply({ ...row, user: "x", lineText: "MILK", printedDate: "soon" }))).toStrictEqual({ items: [row], skippedCount: 0 });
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

  it.each(["not json", "[]", "{}", '{"items":"milk"}', '{"items":[{},{"name":"Milk","quantity":0}]}'])(
    "throws a 502 for the unusable reply %j",
    (text) => {
      expect(() => parseSnapReply(text)).toThrow(expect.objectContaining({ status: 502 }));
    },
  );

  it("replaces the model's date with the printed one, read day first", () => {
    const misread = { ...row, expiry: "2027-09-06", expiryEstimated: true, printedDate: "09/06/2027" };
    expect(parseSnapReply(reply(misread)).items[0]).toMatchObject({ expiry: "2027-06-09", expiryEstimated: false });
  });

  it("keeps the model's date when the printed one can't be parsed", () => {
    const named = { ...row, expiry: "2027-03-12", printedDate: "12 MAR 2027" };
    expect(parseSnapReply(reply(named)).items[0]).toMatchObject({ expiry: "2027-03-12", expiryEstimated: false });
  });

  it("merges identical receipt lines: sums quantities, keeps the earliest date and lower confidence", () => {
    const result = parseSnapReply(
      reply(
        line("SOCADO ASSORTITE", { expiry: "2030-05-01", expiryEstimated: true }),
        line("socado  assortite ", { expiry: null, confidence: "low" }),
        line("SOCADO ASSORTITE", { expiry: "2030-02-01" }),
        line("SOCADO DESSERT"),
      ),
    );
    expect(result.items).toHaveLength(2);
    expect(result.items[0]).toEqual({ ...row, quantity: 3, expiry: "2030-02-01", confidence: "low" });
    expect(result.skippedCount).toBe(0);
  });

  it.each([{ name: "Lettuce" }, { unit: "g" }])("keeps rows with the same line text apart when %j differs", (other) => {
    const result = parseSnapReply(reply(line("ORTOFRUTTA"), line("ORTOFRUTTA", other)));
    expect(result.items).toHaveLength(2);
  });

  it("never merges rows without line text", () => {
    expect(parseSnapReply(reply(row, row)).items).toHaveLength(2);
  });

  it("applies the 50-item limit after merging", () => {
    const repeats = Array.from({ length: 60 }, () => line("WATER"));
    const others = Array.from({ length: 49 }, (_, i) => line(`ITEM ${i}`));
    const result = parseSnapReply(reply(...repeats, ...others));
    expect(result.items).toHaveLength(50);
    expect(result.items[0]?.quantity).toBe(60);
    expect(result.skippedCount).toBe(0);
  });
});
