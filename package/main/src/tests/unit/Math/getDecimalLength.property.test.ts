import { assert, double, integer, maxSafeInteger, property } from "fast-check";

import { getDecimalLength } from "@/Math/getDecimalLength";

describe("getDecimalLength properties", () => {
  it("counts the decimals of a number written with a non-zero last digit", async () => {
    await assert(
      property(
        integer({ min: -9_999_999, max: 9_999_999 }).filter(
          (units) => units % 10 !== 0,
        ),
        integer({ min: 0, max: 6 }),
        (units, scale) => {
          expect(getDecimalLength(Number(`${units}e-${scale}`))).toBe(scale);
        },
      ),
    );
  });

  it("returns 0 for integers", async () => {
    await assert(
      property(maxSafeInteger(), (value) => {
        expect(getDecimalLength(value)).toBe(0);
      }),
    );
  });

  it("returns the smallest precision that reproduces a number printed without an exponent", async () => {
    await assert(
      property(
        double({ min: 1e-6, max: 1e15, noNaN: true, noInteger: true }),
        (value) => {
          const length = getDecimalLength(value);
          expect(Number(value.toFixed(length))).toBe(value);
          expect(Number(value.toFixed(length - 1))).not.toBe(value);
        },
      ),
    );
  });
});
