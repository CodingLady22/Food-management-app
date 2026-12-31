import { describe, expect, it } from "vitest";
import { parsePrintedDate } from "./printedDate.js";

describe("parsePrintedDate", () => {
  it.each([
    ["09/06/2027", "2027-06-09"], // day first, never 6 September
    ["05/03/27", "2027-03-05"],
    ["22.03.2027", "2027-03-22"],
    ["1-2-2027", "2027-02-01"],
    ["09 / 06 / 2027", "2027-06-09"],
    ["22/03/2027(1) R 336 10:37", "2027-03-22"],
    ["BEST BEFORE: 09/06/2027", "2027-06-09"],
    ["2027-06-09", "2027-06-09"],
    ["03/2027", "2027-03-31"],
    ["02.2028", "2028-02-29"],
    ["12/2027", "2027-12-31"],
    ["prod. 09/06/2026 scad. 09/06/2027", "2027-06-09"],
    ["prod. 09/06/2026 scad. 06/2027", "2027-06-30"],
    ["L12.05.10 03/2027", "2027-03-31"],
    ["09 06 2027", "2027-06-09"],
  ])("reads %j as %s", (text, expected) => {
    expect(parsePrintedDate(text)).toBe(expected);
  });

  it.each(["12 MAR 2027", "giugno 2027", "05/03", "13/2027", "30/02/2027", "03/22/2027", "09 06 27", "L26160A003", ""])(
    "leaves %j to the model",
    (text) => {
      expect(parsePrintedDate(text)).toBeNull();
    },
  );
});
