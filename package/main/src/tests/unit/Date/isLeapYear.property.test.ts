import { assert, double, integer, property } from "fast-check";

import { isLeapYear } from "@/Date/isLeapYear";

describe("isLeapYear properties", () => {
  // The whole range of years that Date can represent.
  const years = integer({ min: -271_820, max: 275_759 });

  it("holds exactly when February 29 exists in the year", async () => {
    await assert(
      property(years, (year) => {
        const date = new Date(0);
        date.setUTCFullYear(year, 1, 29);
        expect(isLeapYear(year)).toBe(date.getUTCMonth() === 1);
      }),
    );
  });

  it("repeats every 400 years with 97 leap years per cycle", async () => {
    await assert(
      property(years, (year) => {
        expect(isLeapYear(year + 400)).toBe(isLeapYear(year));
        expect(
          Array.from({ length: 400 }, (_, offset) => year + offset).filter(
            isLeapYear,
          ),
        ).toHaveLength(97);
      }),
    );
  });

  it("is false for anything that is not an integer", async () => {
    await assert(
      property(double({ noInteger: true }), (year) => {
        expect(isLeapYear(year)).toBe(false);
      }),
    );
  });
});
