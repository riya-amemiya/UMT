import { assert, double, maxSafeInteger, oneof, property } from "fast-check";

import { number } from "@/Validate/number";
import { integer } from "@/Validate/number/integer";

describe("integer properties", () => {
  it("accepts exactly the numbers that convert to a bigint", async () => {
    await assert(
      property(oneof(double(), maxSafeInteger()), (value) => {
        let isConvertible = true;
        try {
          BigInt(value);
        } catch {
          isConvertible = false;
        }
        expect(integer().validate(value)).toBe(isConvertible);
      }),
    );
  });

  it("rejects an integer moved by a fraction and reports the message", async () => {
    await assert(
      property(
        maxSafeInteger().map((value) => Math.trunc(value / 2 ** 10)),
        double({ min: 0.01, max: 0.99, noNaN: true }),
        (value, fraction) => {
          const validator = number([integer("not an integer")]);
          expect(validator(value).message).toBe("");
          expect(validator(value + fraction).message).toBe("not an integer");
        },
      ),
    );
  });
});
