import { anything, assert, constantFrom, property } from "fast-check";

import { isNotNullish } from "@/Predicate/isNotNullish";
import { isNullish } from "@/Predicate/isNullish";

describe("isNullish properties", () => {
  it("is true exactly for the values that the ?? operator replaces", async () => {
    const replacement = {};
    await assert(
      property(anything(), (value) => {
        expect(isNullish(value)).toBe((value ?? replacement) === replacement);
      }),
    );
  });

  it("is the opposite of isNotNullish", async () => {
    await assert(
      property(anything(), (value) => {
        expect(isNullish(value)).toBe(!isNotNullish(value));
      }),
    );
  });

  it("does not treat other falsy values as nullish", async () => {
    await assert(
      property(
        constantFrom<unknown>(0, -0, 0n, "", false, Number.NaN),
        (value) => {
          expect(isNullish(value)).toBe(false);
        },
      ),
    );
  });
});
