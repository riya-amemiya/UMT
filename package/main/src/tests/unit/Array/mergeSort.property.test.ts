import {
  array,
  assert,
  compareFunc,
  double,
  integer,
  oneof,
  property,
  string as stringArbitrary,
} from "fast-check";

import { mergeSort } from "@/Array/mergeSort";

// Few distinct keys for many ties, sizes well above the insertion sort cutoff.
const items = array(
  oneof(integer({ min: -5, max: 5 }), integer(), double({ noNaN: true })),
  { maxLength: 200, size: "max" },
).map((keys) => keys.map((key, id) => ({ key, id })));
const byKey = (a: { key: number }, b: { key: number }) =>
  a.key < b.key ? -1 : Number(a.key > b.key);
// Adding 0 folds -0 into 0, because the two are ties.
const keysOf = (values: { key: number }[]) =>
  values.map((item) => item.key + 0);
const byId = (a: { id: number }, b: { id: number }) => a.id - b.id;

describe("mergeSort properties", () => {
  it("orders the keys like the built-in sort and keeps every element", async () => {
    await assert(
      property(items, (values) => {
        const sorted = mergeSort(values, byKey);
        expect(keysOf(sorted)).toEqual(keysOf(values.toSorted(byKey)));
        expect(sorted.toSorted(byId)).toEqual(values);
      }),
    );
  });

  it("sorts primitives in ascending order by default", async () => {
    await assert(
      property(
        array(integer(), { maxLength: 200, size: "max" }),
        array(stringArbitrary({ unit: "binary" }), {
          maxLength: 60,
          size: "max",
        }),
        (numbers, strings) => {
          expect(mergeSort(numbers)).toEqual(numbers.toSorted((a, b) => a - b));
          expect(mergeSort(strings)).toEqual(strings.toSorted());
        },
      ),
    );
  });

  it("follows any consistent comparator", async () => {
    await assert(
      property(items, compareFunc<number>(), (values, compare) => {
        const sorted = mergeSort(values, (a, b) => compare(a.key, b.key));
        expect(
          sorted
            .slice(1)
            .every((item, index) => compare(sorted[index].key, item.key) <= 0),
        ).toBe(true);
        expect(sorted.toSorted(byId)).toEqual(values);
      }),
    );
  });

  it("does not mutate the input", async () => {
    await assert(
      property(items, (values) => {
        const snapshot = values.slice();
        mergeSort(values, byKey);
        expect(values).toEqual(snapshot);
      }),
    );
  });
});
