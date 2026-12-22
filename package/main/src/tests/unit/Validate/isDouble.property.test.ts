import {
  anything,
  array,
  assert,
  bigInt,
  boolean,
  constantFrom,
  dictionary,
  double,
  maxSafeInteger,
  oneof,
  property,
  string,
} from "fast-check";

import { isDouble } from "@/Validate/isDouble";

describe("isDouble properties", () => {
  it("is true exactly for finite numbers with a fractional part", async () => {
    await assert(
      property(oneof(double(), maxSafeInteger()), (value) => {
        const isFractional =
          Number.isFinite(value) && Math.trunc(value) !== value;
        expect(isDouble(value)).toBe(isFractional);
        expect(isDouble(value, false)).toBe(isFractional);
      }),
    );
  });

  it("treats the printed number like the number only in loose mode", async () => {
    await assert(
      property(oneof(double(), maxSafeInteger()), (value) => {
        expect(isDouble(String(value))).toBe(isDouble(value));
        expect(isDouble(String(value), false)).toBe(false);
      }),
    );
  });

  it("is false in strict mode for anything but numbers", async () => {
    await assert(
      property(
        anything({ withBigInt: true, withDate: true }).filter(
          (value) => typeof value !== "number",
        ),
        (value) => {
          expect(isDouble(value, false)).toBe(false);
        },
      ),
    );
  });

  it("is false in loose mode for booleans, nullish values and plain objects", async () => {
    await assert(
      property(
        oneof(
          boolean(),
          constantFrom(null, undefined),
          // toString and valueOf would take part in the numeric conversion.
          dictionary(
            string().filter((key) => !(key in Object.prototype)),
            anything(),
            { noNullPrototype: true },
          ),
        ),
        (value) => {
          expect(isDouble(value)).toBe(false);
        },
      ),
    );
  });

  // isDouble([1.5]) returns true because the array is converted to "1.5", but
  // an array is neither a number nor a string.
  it.fails("is false for arrays", async () => {
    await assert(
      property(array(double()), (value) => {
        expect(isDouble(value)).toBe(false);
      }),
      { examples: [[[1.5]]] },
    );
  });

  // The loose check converts its argument with the global isFinite, which
  // throws a TypeError for bigints and symbols instead of answering false.
  it.fails("is false for bigints and symbols in loose mode", async () => {
    await assert(
      property(oneof(bigInt(), constantFrom(Symbol.iterator)), (value) => {
        expect(isDouble(value)).toBe(false);
      }),
      { examples: [[1n]] },
    );
  });
});
