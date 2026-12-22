import { assert, double, maxSafeInteger, property, string } from "fast-check";

import { even } from "@/Validate/number/even";

describe("even properties", () => {
  it("accepts the doubles of integers and rejects their successors", async () => {
    await assert(
      property(
        maxSafeInteger().map((value) => Math.trunc(value / 4)),
        string(),
        (half, message) => {
          const rule = even(message);
          expect(rule.validate(half * 2)).toBe(true);
          expect(rule.validate(half * 2 + 1)).toBe(false);
          expect(rule.message).toBe(message);
        },
      ),
    );
  });

  it("accepts an integer exactly when its half is an integer", async () => {
    await assert(
      property(double(), (value) => {
        expect(even().validate(value)).toBe(
          Number.isInteger(value) && Number.isInteger(value / 2),
        );
      }),
      {
        examples: [
          [Number.NaN],
          [Number.POSITIVE_INFINITY],
          [-0],
          [Number.MIN_VALUE],
        ],
      },
    );
  });
});
