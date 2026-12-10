import { describe, expect, it } from "vitest";
import { bulkItemsSchema, createItemSchema, EXPIRY_REQUIRED_MESSAGE, updateItemSchema } from "./items.schemas.js";

const iso = (offsetDays: number): string => new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);

const valid = { name: "  Milk ", quantity: 2, unit: "L", purchaseDate: iso(0), expiry: iso(5) };

const issues = (schema: typeof createItemSchema | typeof bulkItemsSchema, body: unknown): string[] => {
  const result = schema.safeParse(body);
  return result.success ? [] : result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};

describe("createItemSchema", () => {
  it("accepts a valid item, trims the name and parses dates to UTC midnight", () => {
    const result = createItemSchema.safeParse(valid);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Milk");
      expect(result.data.expiry?.toISOString()).toBe(`${iso(5)}T00:00:00.000Z`);
    }
  });

  describe("expiry is required: a date or explicit null", () => {
    it("accepts explicit null as 'No expiry date'", () => {
      const result = createItemSchema.safeParse({ ...valid, expiry: null });
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.expiry).toBeNull();
    });

    it("rejects a missing expiry key", () => {
      const { expiry: _omit, ...withoutExpiry } = valid;
      expect(issues(createItemSchema, withoutExpiry)).toEqual([`expiry: ${EXPIRY_REQUIRED_MESSAGE}`]);
    });

    it.each(["", "   "])("rejects an empty expiry string (%j)", (expiry) => {
      expect(issues(createItemSchema, { ...valid, expiry })).toEqual([`expiry: ${EXPIRY_REQUIRED_MESSAGE}`]);
    });

    it.each(["2026-02-30", "tomorrow", "10/12/2026", 5, true])("rejects a malformed expiry (%j)", (expiry) => {
      expect(issues(createItemSchema, { ...valid, expiry })).toEqual(["expiry: Enter a valid date (YYYY-MM-DD)"]);
    });
  });

  describe("date rules", () => {
    it("rejects expiry today and in the past, accepts tomorrow", () => {
      expect(issues(createItemSchema, { ...valid, expiry: iso(0) })).toEqual(["expiry: Expiry date must be tomorrow or later"]);
      expect(issues(createItemSchema, { ...valid, expiry: iso(-3), purchaseDate: null })).toEqual([
        "expiry: Expiry date must be tomorrow or later",
      ]);
      expect(issues(createItemSchema, { ...valid, expiry: iso(1) })).toEqual([]);
    });

    it("allows a purchase date up to tomorrow, not beyond", () => {
      expect(issues(createItemSchema, { ...valid, purchaseDate: iso(1), expiry: iso(3) })).toEqual([]);
      expect(issues(createItemSchema, { ...valid, purchaseDate: iso(2), expiry: iso(3) })).toEqual([
        "purchaseDate: Purchase date cannot be in the future",
      ]);
    });

    // On create, expiry >= tomorrow >= the latest allowed purchase date, so "expiry before purchase"
    // can only trigger on update (covered in dates.test.ts). Equal dates must pass.
    it("accepts expiry equal to the purchase date (purchased tomorrow via timezone slack)", () => {
      expect(issues(createItemSchema, { ...valid, purchaseDate: iso(1), expiry: iso(1) })).toEqual([]);
    });

    it("skips the date rules when there are no dates", () => {
      expect(issues(createItemSchema, { name: "Salt", quantity: 1, expiry: null })).toEqual([]);
    });
  });

  it("treats a missing or null purchaseDate as not recorded", () => {
    for (const body of [{ ...valid, purchaseDate: null }, { name: "Salt", quantity: 1, expiry: null }]) {
      const result = createItemSchema.safeParse(body);
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.purchaseDate).toBeNull();
    }
  });

  it("defaults unit to an empty string", () => {
    const result = createItemSchema.safeParse({ name: "Salt", quantity: 1, expiry: null });
    expect(result.success && result.data.unit).toBe("");
  });

  it("trims and lowercases the unit on create, update and bulk", () => {
    const body = { ...valid, unit: "  KG " };
    const created = createItemSchema.safeParse(body);
    const updated = updateItemSchema.safeParse(body);
    const bulk = bulkItemsSchema.safeParse({ items: [body] });
    expect(created.success && created.data.unit).toBe("kg");
    expect(updated.success && updated.data.unit).toBe("kg");
    expect(bulk.success && bulk.data.items[0]?.unit).toBe("kg");
  });

  it("rejects a unit longer than 30 characters", () => {
    expect(issues(createItemSchema, { ...valid, unit: "x".repeat(31) })).toEqual([
      "unit: Unit must be at most 30 characters",
    ]);
  });

  it("strips user and source so a client can never choose them", () => {
    const result = createItemSchema.safeParse({ ...valid, user: "someone-else", source: "ai" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).not.toHaveProperty("user");
      expect(result.data).not.toHaveProperty("source");
    }
  });

  it.each([
    [{ ...valid, name: "   " }, "name: Name is required"],
    [{ ...valid, quantity: -1 }, "quantity: Quantity cannot be negative"],
    [{ ...valid, quantity: "2" }, "quantity: Quantity must be a number"],
  ])("rejects invalid fields (%#)", (body, message) => {
    expect(issues(createItemSchema, body)).toEqual([message]);
  });
});

describe("updateItemSchema", () => {
  it("requires expiry too, but leaves the date rules to the service", () => {
    expect(updateItemSchema.safeParse({ ...valid, expiry: iso(-10) }).success).toBe(true); // unchanged past date is allowed to pass the schema
    expect(updateItemSchema.safeParse({ ...valid, expiry: null }).success).toBe(true);
    const { expiry: _omit, ...withoutExpiry } = valid;
    expect(updateItemSchema.safeParse(withoutExpiry).success).toBe(false);
  });
});

describe("bulkItemsSchema", () => {
  it("accepts a list of valid items", () => {
    expect(issues(bulkItemsSchema, { items: [valid, { ...valid, expiry: null }] })).toEqual([]);
  });

  it("is all-or-nothing and names the row and field that failed", () => {
    const body = { items: [valid, { ...valid, purchaseDate: null, expiry: iso(-1) }, { ...valid, name: "" }] };
    expect(issues(bulkItemsSchema, body)).toEqual([
      "items.1.expiry: Expiry date must be tomorrow or later",
      "items.2.name: Name is required",
    ]);
  });

  it("names the row for a missing expiry", () => {
    const { expiry: _omit, ...withoutExpiry } = valid;
    expect(issues(bulkItemsSchema, { items: [valid, withoutExpiry] })).toEqual([`items.1.expiry: ${EXPIRY_REQUIRED_MESSAGE}`]);
  });

  it("rejects an empty list and more than 50 items", () => {
    expect(issues(bulkItemsSchema, { items: [] })).toEqual(["items: Add at least one item"]);
    expect(issues(bulkItemsSchema, { items: Array.from({ length: 51 }, () => valid) })).toEqual([
      "items: You can add at most 50 items at once",
    ]);
  });
});
