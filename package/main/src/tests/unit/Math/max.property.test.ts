import { array, assert, double, nat, property } from "fast-check";

import { max } from "@/Math/max";
import { min } from "@/Math/min";

const numbers = array(double({ noNaN: true }), { minLength: 1 });

describe("max properties", () => {
  it("returns an input that no other input exceeds", async () => {
    await assert(
      property(numbers, (values) => {
        const result = max(...values);
        expect(values.some((value) => Object.is(value, result))).toBe(true);
        for (const value of values) {
          expect(value).toBeLessThanOrEqual(result);
        }
      }),
    );
  });

  it("negates to the min of the negated numbers", async () => {
    await assert(
      property(numbers, (values) => {
        expect(-max(...values)).toBe(min(...values.map((value) => -value)));
      }),
    );
  });

  it("combines the results of two parts, including empty ones", async () => {
    await assert(
      property(numbers, nat(), (values, position) => {
        const split = position % (values.length + 1);
        expect(
          max(max(...values.slice(0, split)), max(...values.slice(split))),
        ).toBe(max(...values));
      }),
    );
  });

  it("returns NaN when any input is NaN", async () => {
    await assert(
      property(numbers, nat(), (values, position) => {
        expect(
          max(
            ...values.toSpliced(position % (values.length + 1), 0, Number.NaN),
          ),
        ).toBeNaN();
      }),
    );
  });
});
