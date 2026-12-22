import { assert, double, property, string } from "fast-check";

import { between } from "@/Validate/number/between";
import { maxValue } from "@/Validate/number/maxValue";
import { minValue } from "@/Validate/number/minValue";

describe("between properties", () => {
  it("is the conjunction of minValue and maxValue", async () => {
    await assert(
      property(double(), double(), double(), (min, max, value) => {
        expect(between(min, max).validate(value)).toBe(
          minValue(min).validate(value) && maxValue(max).validate(value),
        );
      }),
    );
  });

  it("accepts exactly the values that clamping leaves unchanged", async () => {
    await assert(
      property(
        double({ noNaN: true }),
        double({ noNaN: true }),
        double(),
        (first, second, value) => {
          const min = Math.min(first, second);
          const max = Math.max(first, second);
          expect(between(min, max).validate(value)).toBe(
            Math.min(Math.max(value, min), max) === value,
          );
        },
      ),
    );
  });

  it("includes both bounds and is empty when they are reversed", async () => {
    await assert(
      property(
        double({ noNaN: true }),
        double({ noNaN: true }),
        string(),
        (min, max, message) => {
          const rule = between(min, max, message);
          expect(rule.validate(min)).toBe(min <= max);
          expect(rule.validate(max)).toBe(min <= max);
          expect(rule.message).toBe(message);
        },
      ),
    );
  });
});
