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

import { isNumber } from "@/Validate/isNumber";

describe("isNumber properties", () => {
  it("is true exactly for finite numbers", async () => {
    await assert(
      property(double(), (value) => {
        const isFiniteNumber = Math.abs(value) <= Number.MAX_VALUE;
        expect(isNumber(value)).toBe(isFiniteNumber);
        expect(isNumber(value, false)).toBe(isFiniteNumber);
      }),
    );
  });

  it("treats the printed number like the number only in loose mode", async () => {
    await assert(
      property(double(), (value) => {
        expect(isNumber(String(value))).toBe(isNumber(value));
        expect(isNumber(String(value), false)).toBe(false);
      }),
    );
  });

  it("is false for text that is not entirely numeric", async () => {
    await assert(
      property(
        double(),
        constantFrom("px", "%", " 1", "..", "-", "_0", ",5", "あ"),
        (value, suffix) => {
          expect(isNumber(`${value}${suffix}`)).toBe(false);
        },
      ),
    );
  });

  it("is false for objects, arrays, booleans and nullish values", async () => {
    await assert(
      property(
        anything({
          withDate: true,
          withMap: true,
          withNullPrototype: true,
        }).filter(
          (value) => typeof value !== "number" && typeof value !== "string",
        ),
        (value) => {
          expect(isNumber(value)).toBe(false);
          expect(isNumber(value, false)).toBe(false);
        },
      ),
    );
  });

  it("is false for any string, bigint or symbol in strict mode", async () => {
    await assert(
      property(
        oneof(string(), bigInt(), constantFrom(Symbol.iterator)),
        (value) => {
          expect(isNumber(value, false)).toBe(false);
        },
      ),
    );
  });

  // The loose check converts its argument with the global isFinite, which
  // throws a TypeError for bigints and symbols instead of answering false.
  it.fails("is false for bigints and symbols in loose mode", async () => {
    await assert(
      property(oneof(bigInt(), constantFrom(Symbol.iterator)), (value) => {
        expect(isNumber(value)).toBe(false);
      }),
      { examples: [[1n]] },
    );
  });
});
