import {
  array,
  assert,
  constantFrom,
  integer,
  oneof,
  property,
} from "fast-check";

import { getArraysCommon } from "@/Array/getArraysCommon";

const value = oneof(
  integer({ min: 0, max: 150 }),
  constantFrom<unknown>("a", "b", null, undefined, Number.NaN, true),
);
// Longer than 120 elements at times, where the lookup switches to a Set.
const values = array(value, { maxLength: 200, size: "max" });

describe("getArraysCommon properties", () => {
  it("returns the distinct values of the first array that every array includes", async () => {
    await assert(
      property(
        values,
        array(values, { minLength: 1, maxLength: 3 }),
        (first, others) => {
          expect(getArraysCommon(first, ...others)).toEqual(
            [...new Set(first)].filter((item) =>
              others.every((other) => other.includes(item)),
            ),
          );
        },
      ),
    );
  });

  it("contains the same values whatever the order of the arrays", async () => {
    await assert(
      property(values, values, (first, second) => {
        expect(new Set(getArraysCommon<unknown[]>(first, second))).toEqual(
          new Set(getArraysCommon<unknown[]>(second, first)),
        );
      }),
    );
  });

  it("returns every distinct value when an array is compared with itself", async () => {
    await assert(
      property(values, (items) => {
        expect(getArraysCommon(items, items)).toEqual([...new Set(items)]);
      }),
    );
  });

  it("returns a copy of a single array", async () => {
    await assert(
      property(values, (items) => {
        const common = getArraysCommon<unknown[]>(items);
        expect(common).toEqual(items);
        expect(common).not.toBe(items);
      }),
    );
  });
});
