import { assert, constantFrom, double, integer, property } from "fast-check";

import { isPerfectSquare } from "@/Validate/isPerfectSquare";

describe("isPerfectSquare properties", () => {
  it("accepts the square of every integer up to the safe limit", async () => {
    await assert(
      property(
        integer({
          min: 0,
          max: Math.floor(Math.sqrt(Number.MAX_SAFE_INTEGER)),
        }),
        (root) => {
          expect(isPerfectSquare(root * root)).toBe(true);
        },
      ),
    );
  });

  it("rejects every integer between two neighbouring squares", async () => {
    await assert(
      property(
        integer({
          min: 1,
          max: Math.floor(Math.sqrt(Number.MAX_SAFE_INTEGER)) - 1,
        }).chain((root) =>
          integer({ min: 1, max: 2 * root }).map(
            (distance) => root * root + distance,
          ),
        ),
        (value) => {
          expect(isPerfectSquare(value)).toBe(false);
        },
      ),
    );
  });

  it("rejects neighbours of large squares", async () => {
    await assert(
      property(
        integer({
          min: 2 ** 26,
          max: Math.floor(Math.sqrt(Number.MAX_SAFE_INTEGER)) - 1,
        }),
        (root) => {
          expect(isPerfectSquare(root * root + 1)).toBe(false);
        },
      ),
      { examples: [[2 ** 26]] },
    );
  });

  it("rejects negative numbers and multiples of 1/1024 that are not integers", async () => {
    await assert(
      property(
        integer({ min: 0, max: 2 ** 30 }),
        integer({ min: 1, max: 1023 }),
        double({ max: -Number.MIN_VALUE, noNaN: true }),
        (whole, part, negative) => {
          expect(isPerfectSquare(whole + part / 1024)).toBe(false);
          expect(isPerfectSquare(negative)).toBe(false);
        },
      ),
    );
  });

  it("rejects the next number after a square", async () => {
    await assert(
      property(constantFrom(1, 4, 16), (square) => {
        expect(isPerfectSquare(square * (1 + Number.EPSILON))).toBe(false);
      }),
      { examples: [[1]] },
    );
  });
});
