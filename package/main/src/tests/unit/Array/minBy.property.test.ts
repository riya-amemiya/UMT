import {
  array,
  assert,
  constant,
  double,
  integer,
  oneof,
  property,
  record,
} from "fast-check";

import { maxBy } from "@/Array/maxBy";
import { minBy } from "@/Array/minBy";

const items = array(
  record({ key: oneof(integer({ min: -3, max: 3 }), double({ noNaN: true })) }),
);

describe("minBy properties", () => {
  it("returns the first of the elements with the smallest key", async () => {
    await assert(
      property(items, (values) => {
        const keys = values.map((item) => item.key);
        const result = minBy(values, (item) => item.key);
        expect(result).toBe(
          values.find((item) => item.key === Math.min(...keys)),
        );
      }),
    );
  });

  it("mirrors maxBy when the keys are negated", async () => {
    await assert(
      property(items, (values) => {
        expect(minBy(values, (item) => item.key)).toBe(
          maxBy(values, (item) => -item.key),
        );
      }),
    );
  });

  it("ignores NaN keys after the first element", async () => {
    await assert(
      property(
        integer(),
        array(oneof(integer(), constant(Number.NaN))),
        (head, tail) => {
          const numbers = [head, ...tail];
          expect(minBy(numbers, (value) => value)).toBe(
            Math.min(...numbers.filter((value) => !Number.isNaN(value))),
          );
        },
      ),
    );
  });
});
