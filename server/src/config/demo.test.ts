import { describe, expect, it } from "vitest";
import { GUEST_EMAIL, isDemoEmail } from "./demo.js";

describe("isDemoEmail", () => {
  it("is true only for the Guest email", () => {
    expect(isDemoEmail(GUEST_EMAIL)).toBe(true);
    expect(isDemoEmail("someone@example.com")).toBe(false);
    expect(isDemoEmail(`x${GUEST_EMAIL}`)).toBe(false);
    expect(isDemoEmail("")).toBe(false);
  });
});
