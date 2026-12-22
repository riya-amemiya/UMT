import {
  assert,
  constantFrom,
  double,
  maxSafeInteger,
  property,
  string,
} from "fast-check";

import { even } from "@/Validate/number/even";
import { odd } from "@/Validate/number/odd";

describe("odd properties", () => {
  it("rejects the doubles of integers and accepts their successors", async () => {
    await assert(
      property(
        maxSafeInteger().map((value) => Math.trunc(value / 4)),
        string(),
        (half, message) => {
          const rule = odd(message);
          expect(rule.validate(half * 2)).toBe(false);
          expect(rule.validate(half * 2 + 1)).toBe(true);
          expect(rule.message).toBe(message);
        },
      ),
    );
  });

  it("splits the integers with even and rejects fractions like even", async () => {
    await assert(
      property(double({ noNaN: true, noDefaultInfinity: true }), (value) => {
        expect(odd().validate(value)).toBe(
          Number.isInteger(value) && !even().validate(value),
        );
      }),
    );
  });

  // odd() returns true for NaN and both infinities, which are not odd numbers.
  it.fails("rejects NaN and the infinities", async () => {
    await assert(
      property(
        constantFrom(
          Number.NaN,
          Number.POSITIVE_INFINITY,
          Number.NEGATIVE_INFINITY,
        ),
        (value) => {
          expect(odd().validate(value)).toBe(false);
        },
      ),
      { examples: [[Number.NaN]] },
    );
  });
});
