import { Types } from "mongoose";
import { describe, expect, it } from "vitest";
import { parseObjectId, toItemDto } from "./items.service.js";

describe("parseObjectId", () => {
  it("accepts a 24-character hex id", () => {
    const id = new Types.ObjectId().toString();
    expect(parseObjectId(id)?.toString()).toBe(id);
  });

  // Types.ObjectId.isValid accepts the 12-character string; we must not.
  it.each(["", "abc", "123456789012", "zzzzzzzzzzzzzzzzzzzzzzzz", "../etc/passwd", `${"a".repeat(23)}`])(
    "rejects %j so the caller returns 404",
    (id) => {
      expect(parseObjectId(id)).toBeNull();
    },
  );
});

describe("toItemDto", () => {
  const now = new Date("2026-12-10T12:00:00.000Z");
  const base = { _id: new Types.ObjectId(), name: "Milk", quantity: 1, unit: "L", source: "manual" as const };

  it("serialises dates as YYYY-MM-DD and computes daysLeft", () => {
    const dto = toItemDto(
      { ...base, purchaseDate: new Date("2026-12-09T00:00:00.000Z"), expiry: new Date("2026-12-13T00:00:00.000Z") },
      now,
    );
    expect(dto).toMatchObject({ purchaseDate: "2026-12-09", expiry: "2026-12-13", daysLeft: 3, id: base._id.toString() });
  });

  it("maps a missing expiry to null and daysLeft null", () => {
    expect(toItemDto({ ...base, purchaseDate: null, expiry: null }, now)).toMatchObject({
      purchaseDate: null,
      expiry: null,
      daysLeft: null,
    });
  });

  it("never exposes the owner", () => {
    expect(toItemDto({ ...base, purchaseDate: null, expiry: null }, now)).not.toHaveProperty("user");
  });
});
