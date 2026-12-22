import {
  array,
  assert,
  compareFunc,
  double,
  integer,
  oneof,
  property,
} from "fast-check";

import { mode } from "@/Math/mode";

const numbers = array(
  oneof(integer({ min: -3, max: 3 }), double({ noNaN: true })),
);

describe("mode properties", () => {
  it("returns exactly the values that no other value outnumbers", async () => {
    await assert(
      property(numbers, (values) => {
        const count = (target: number) =>
          values.filter((value) => value === target).length;
        const modes = mode(values);
        for (const value of values) {
          expect(modes.some((candidate) => candidate === value)).toBe(
            values.every((other) => count(other) <= count(value)),
          );
        }
      }),
    );
  });

  it("returns input values in strictly ascending order", async () => {
    await assert(
      property(numbers, (values) => {
        const modes = mode(values);
        for (const [index, value] of modes.entries()) {
          expect(values.some((other) => other === value)).toBe(true);
          expect(index === 0 || modes[index - 1] < value).toBe(true);
        }
      }),
    );
  });

  it("ignores the order of the input and does not change it", async () => {
    await assert(
      property(
        array(integer({ min: -5, max: 5 })),
        compareFunc<number>(),
        (values, compare) => {
          const snapshot = [...values];
          expect(mode(values.toSorted(compare))).toEqual(mode(values));
          expect(values).toEqual(snapshot);
        },
      ),
    );
  });
});
