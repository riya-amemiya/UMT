import { assert, double, property, string } from "fast-check";

import { number } from "@/Validate/number";
import { maxValue } from "@/Validate/number/maxValue";
import { minValue } from "@/Validate/number/minValue";

describe("maxValue properties", () => {
  it("accepts exactly the values that are the smaller of the two", async () => {
    await assert(
      property(double(), double(), (limit, value) => {
        expect(maxValue(limit).validate(value)).toBe(
          Math.min(value, limit) === value,
        );
      }),
    );
  });

  it("mirrors minValue under negation", async () => {
    await assert(
      property(double(), double(), (limit, value) => {
        expect(maxValue(limit).validate(value)).toBe(
          minValue(-limit).validate(-value),
        );
      }),
    );
  });

  it("gives its message to number() when the limit is exceeded", async () => {
    await assert(
      property(
        double({ noNaN: true }),
        double({ noNaN: true }),
        string(),
        (limit, value, message) => {
          expect(number([maxValue(limit, message)])(value).message).toBe(
            value > limit ? message : "",
          );
        },
      ),
    );
  });
});
