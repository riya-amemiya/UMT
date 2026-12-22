import { array, assert, double, nat, property } from "fast-check";

import { max } from "@/Math/max";
import { min } from "@/Math/min";

const numbers = array(double({ noNaN: true }), { minLength: 1 });

describe("min properties", () => {
  it("returns an input that is not above any other input", async () => {
    await assert(
      property(numbers, (values) => {
        const result = min(...values);
        expect(values.some((value) => Object.is(value, result))).toBe(true);
        for (const value of values) {
          expect(value).toBeGreaterThanOrEqual(result);
        }
      }),
    );
  });

  it("negates to the max of the negated numbers", async () => {
    await assert(
      property(numbers, (values) => {
        expect(-min(...values)).toBe(max(...values.map((value) => -value)));
      }),
    );
  });

  it("combines the results of two parts, including empty ones", async () => {
    await assert(
      property(numbers, nat(), (values, position) => {
        const split = position % (values.length + 1);
        expect(
          min(min(...values.slice(0, split)), min(...values.slice(split))),
        ).toBe(min(...values));
      }),
    );
  });

  it("returns NaN when any input is NaN", async () => {
    await assert(
      property(numbers, nat(), (values, position) => {
        expect(
          min(
            ...values.toSpliced(position % (values.length + 1), 0, Number.NaN),
          ),
        ).toBeNaN();
      }),
    );
  });
});
