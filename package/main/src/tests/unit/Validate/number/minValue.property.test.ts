import { assert, double, property, string } from "fast-check";

import { number } from "@/Validate/number";
import { maxValue } from "@/Validate/number/maxValue";
import { minValue } from "@/Validate/number/minValue";

describe("minValue properties", () => {
  it("accepts exactly the values that are the larger of the two", async () => {
    await assert(
      property(double(), double(), (limit, value) => {
        expect(minValue(limit).validate(value)).toBe(
          Math.max(value, limit) === value,
        );
      }),
    );
  });

  it("covers every number together with maxValue, sharing only the limit", async () => {
    await assert(
      property(
        double({ noNaN: true }),
        double({ noNaN: true }),
        (limit, value) => {
          const isAbove = minValue(limit).validate(value);
          const isBelow = maxValue(limit).validate(value);
          expect(isAbove || isBelow).toBe(true);
          expect(isAbove && isBelow).toBe(value === limit);
        },
      ),
    );
  });

  it("gives its message to number() below the limit", async () => {
    await assert(
      property(
        double({ noNaN: true }),
        double({ noNaN: true }),
        string(),
        (limit, value, message) => {
          expect(number([minValue(limit, message)])(value).message).toBe(
            value < limit ? message : "",
          );
        },
      ),
    );
  });
});
