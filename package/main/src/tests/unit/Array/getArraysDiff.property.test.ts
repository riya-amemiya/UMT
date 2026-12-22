import {
  array,
  assert,
  constantFrom,
  integer,
  oneof,
  property,
  uniqueArray,
} from "fast-check";

import { getArraysDiff } from "@/Array/getArraysDiff";

const value = oneof(
  integer({ min: 0, max: 20 }),
  constantFrom<unknown>("a", "b", null, undefined, Number.NaN, true),
);
const distinctValues = uniqueArray(value);

describe("getArraysDiff properties", () => {
  it("returns the values found in exactly one array when no array repeats a value", async () => {
    await assert(
      property(
        distinctValues,
        array(distinctValues, { maxLength: 3 }),
        (first, others) => {
          const arrays = [first, ...others];
          expect(getArraysDiff(first, ...others)).toEqual(
            arrays
              .flat()
              .filter(
                (item) =>
                  arrays.filter((items) => items.includes(item)).length === 1,
              ),
          );
        },
      ),
    );
  });

  it("returns nothing when an array without repeated values is compared with itself", async () => {
    await assert(
      property(distinctValues, (items) => {
        expect(getArraysDiff(items, items)).toEqual([]);
      }),
    );
  });

  it("never returns a value that two arrays share, even with repeated values", async () => {
    await assert(
      property(array(value), array(value), (first, second) => {
        for (const item of getArraysDiff<unknown[]>(first, second)) {
          expect(
            (first as unknown[]).includes(item) !==
              (second as unknown[]).includes(item),
          ).toBe(true);
        }
      }),
    );
  });

  // getArraysDiff([2, 2], [1]) returns [2, 1] but getArraysDiff([1], [2, 2])
  // returns [1]: repeated values are only merged in the first array.
  it.fails("contains the same values whatever the order of the arrays", async () => {
    await assert(
      property(array(value), array(value), (first, second) => {
        expect(new Set(getArraysDiff<unknown[]>(first, second))).toEqual(
          new Set(getArraysDiff<unknown[]>(second, first)),
        );
      }),
      { examples: [[[2, 2], [1]]] },
    );
  });
});
