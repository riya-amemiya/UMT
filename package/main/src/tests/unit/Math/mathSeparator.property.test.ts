import {
  assert,
  integer,
  maxSafeNat,
  nat,
  property,
  string as stringArbitrary,
} from "fast-check";

import { mathSeparator } from "@/Math/mathSeparator";

describe("mathSeparator properties", () => {
  it("splits an integer into its leading place value and the rest", async () => {
    await assert(
      property(maxSafeNat(), (value) => {
        const [primary, remainder] = mathSeparator(value);
        expect(primary + remainder).toBe(value);
        expect(String(primary)).toBe(
          value < 10 ? String(value) : `1${"0".repeat(`${value}`.length - 1)}`,
        );
      }),
    );
  });

  it("keeps the decimals in the remainder", async () => {
    await assert(
      property(nat(999_999), integer({ min: 0, max: 5 }), (units, scale) => {
        const value = Number(`${units}e-${scale}`);
        const [primary, remainder] = mathSeparator(value);
        expect(primary).toBe(mathSeparator(Math.floor(value))[0]);
        expect(Math.abs(primary + remainder - value)).toBeLessThanOrEqual(
          2 * Number.EPSILON * value,
        );
      }),
    );
  });

  it("treats a number and its string form alike", async () => {
    await assert(
      property(maxSafeNat(), nat(999_999), (integerPart, fraction) => {
        expect(mathSeparator(String(integerPart))).toEqual(
          mathSeparator(integerPart),
        );
        const decimal = fraction / 1000;
        expect(mathSeparator(String(decimal))).toEqual(mathSeparator(decimal));
      }),
    );
  });

  it("returns [0, 0] for text that is not a number", async () => {
    await assert(
      property(stringArbitrary({ unit: "grapheme" }), (text) => {
        expect(mathSeparator(`#${text}`)).toEqual([0, 0]);
      }),
    );
  });
});
