import {
  array,
  assert,
  compareFunc,
  double,
  integer,
  nat,
  oneof,
  property,
  string as stringArbitrary,
} from "fast-check";

import { quickSortSimple } from "@/Simple/Array/quickSortSimple";

// Few distinct keys for many ties, sizes well above the insertion sort cutoff.
const items = array(
  oneof(integer({ min: -5, max: 5 }), integer(), double({ noNaN: true })),
  { maxLength: 200, size: "max" },
).map((keys) => keys.map((key, id) => ({ key, id })));
const nonEmptyItems = items.filter((values) => values.length > 0);

const byKey = (a: { key: number }, b: { key: number }) =>
  a.key < b.key ? -1 : Number(a.key > b.key);
// Adding 0 folds -0 into 0, because the two are ties.
const keysOf = (values: { key: number }[]) =>
  values.map((item) => item.key + 0);
const byId = (a: { id: number }, b: { id: number }) => a.id - b.id;

describe("quickSortSimple properties", () => {
  it("orders the keys like the built-in sort and keeps every element", async () => {
    await assert(
      property(items, (values) => {
        const sorted = quickSortSimple(values, byKey);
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
          expect(quickSortSimple(numbers)).toEqual(
            numbers.toSorted((a, b) => a - b),
          );
          expect(quickSortSimple(strings)).toEqual(strings.toSorted());
        },
      ),
    );
  });

  it("follows any consistent comparator", async () => {
    await assert(
      property(items, compareFunc<number>(), (values, compare) => {
        const sorted = quickSortSimple(values, (a, b) => compare(a.key, b.key));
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
        quickSortSimple(values, byKey);
        expect(values).toEqual(snapshot);
      }),
    );
  });

  it("sorts only the inclusive range and leaves the rest in place", async () => {
    await assert(
      property(nonEmptyItems, nat(), nat(), (values, first, second) => {
        const start = Math.min(first % values.length, second % values.length);
        const end = Math.max(first % values.length, second % values.length);
        const sorted = quickSortSimple(values, byKey, start, end);
        expect(sorted.slice(0, start)).toEqual(values.slice(0, start));
        expect(sorted.slice(end + 1)).toEqual(values.slice(end + 1));
        const inside = sorted.slice(start, end + 1);
        expect(keysOf(inside)).toEqual(
          keysOf(values.slice(start, end + 1).toSorted(byKey)),
        );
        expect(inside.toSorted(byId)).toEqual(values.slice(start, end + 1));
      }),
    );
  });

  it("falls back to the full bounds for indices outside the array", async () => {
    await assert(
      property(
        items,
        integer({ max: -1 }),
        nat(),
        (values, negative, excess) => {
          const sorted = quickSortSimple(values, byKey);
          const beyond = values.length + excess;
          expect(quickSortSimple(values, byKey, negative, beyond)).toEqual(
            sorted,
          );
          expect(quickSortSimple(values, byKey, beyond, negative)).toEqual(
            sorted,
          );
        },
      ),
    );
  });

  it("starts at 0 when startID is greater than endID", async () => {
    await assert(
      property(
        items.filter((values) => values.length > 1),
        nat(),
        nat(),
        (values, first, second) => {
          const end = first % (values.length - 1);
          const start = end + 1 + (second % (values.length - end - 1));
          expect(quickSortSimple(values, byKey, start, end)).toEqual(
            quickSortSimple(values, byKey, 0, end),
          );
        },
      ),
    );
  });
});
