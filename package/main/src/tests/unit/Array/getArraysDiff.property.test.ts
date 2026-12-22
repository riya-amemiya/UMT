import {
  array,
  assert,
  constantFrom,
  integer,
  oneof,
  property,
} from "fast-check";

import { getArraysDiff } from "@/Array/getArraysDiff";

const value = oneof(
  integer({ min: 0, max: 20 }),
  constantFrom<unknown>("a", "b", null, undefined, Number.NaN, true),
);
const values = array(value);

describe("getArraysDiff properties", () => {
  it("returns each value found in exactly one array once, in order of appearance", async () => {
    await assert(
      property(values, array(values, { maxLength: 3 }), (first, others) => {
        const arrays = [first, ...others];
        expect(getArraysDiff(first, ...others)).toEqual([
          ...new Set(
            arrays
              .flat()
              .filter(
                (item) =>
                  arrays.filter((items) => items.includes(item)).length === 1,
              ),
          ),
        ]);
      }),
      { examples: [[[1], [[2, 2]]]] },
    );
  });

  it("returns nothing when an array is compared with itself", async () => {
    await assert(
      property(values, (items) => {
        expect(getArraysDiff(items, items)).toEqual([]);
      }),
    );
  });

  it("contains the same values whatever the order of the arrays", async () => {
    await assert(
      property(values, values, (first, second) => {
        expect(new Set(getArraysDiff<unknown[]>(first, second))).toEqual(
          new Set(getArraysDiff<unknown[]>(second, first)),
        );
      }),
      { examples: [[[2, 2], [1]]] },
    );
  });
});
