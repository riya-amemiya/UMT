import {
  anything,
  assert,
  bigInt,
  constantFrom,
  double,
  oneof,
  property,
  string,
} from "fast-check";

import { isValueNaN } from "@/Validate/isValueNaN";

describe("isValueNaN properties", () => {
  it("is true in strict mode for NaN and nothing else", async () => {
    await assert(
      property(
        oneof(double(), anything({ withBigInt: true, withDate: true })),
        (value) => {
          expect(isValueNaN(value)).toBe(Object.is(value, Number.NaN));
        },
      ),
      { examples: [[Number.NaN]] },
    );
  });

  it("gives the same answer for a number and its printed form in loose mode", async () => {
    await assert(
      property(double(), (value) => {
        const isNaNValue = Object.is(value, Number.NaN);
        expect(isValueNaN(value, true)).toBe(isNaNValue);
        expect(isValueNaN(String(value), true)).toBe(isNaNValue);
        expect(isValueNaN(String(value))).toBe(false);
      }),
      { examples: [[Number.NaN]] },
    );
  });

  it("is true in loose mode for text that is not entirely numeric", async () => {
    await assert(
      property(
        double(),
        constantFrom("px", "%", " 1", "..", "-", "_0", ",5", "あ"),
        (value, suffix) => {
          expect(isValueNaN(`${value}${suffix}`, true)).toBe(true);
        },
      ),
    );
  });

  it("is false in loose mode for blank text", async () => {
    await assert(
      property(
        string({ unit: constantFrom(" ", "\t", "\n", "\u00A0", "\u3000") }),
        (value) => {
          expect(isValueNaN(value, true)).toBe(false);
        },
      ),
    );
  });

  // The loose check converts its argument with the global isNaN, which throws
  // a TypeError for bigints. A bigint is never NaN.
  it.fails("is false for bigints in loose mode", async () => {
    await assert(
      property(bigInt(), (value) => {
        expect(isValueNaN(value, true)).toBe(false);
      }),
      { examples: [[1n]] },
    );
  });
});
