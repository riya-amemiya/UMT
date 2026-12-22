import {
  array,
  assert,
  compareFunc,
  constant,
  double,
  integer,
  nat,
  oneof,
  property,
  string as stringArbitrary,
} from "fast-check";

import { dualPivotQuickSort } from "@/Array/dualPivotQuickSort";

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

describe("dualPivotQuickSort properties", () => {
  it("orders the keys like the built-in sort and keeps every element", async () => {
    await assert(
      property(items, (values) => {
        const sorted = dualPivotQuickSort(values, byKey);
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
          expect(dualPivotQuickSort(numbers)).toEqual(
            numbers.toSorted((a, b) => a - b),
          );
          expect(dualPivotQuickSort(strings)).toEqual(strings.toSorted());
        },
      ),
    );
  });

  it("follows any consistent comparator", async () => {
    await assert(
      property(items, compareFunc<number>(), (values, compare) => {
        const sorted = dualPivotQuickSort(values, (a, b) =>
          compare(a.key, b.key),
        );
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
        dualPivotQuickSort(values, byKey);
        expect(values).toEqual(snapshot);
      }),
    );
  });

  it("sorts only the inclusive range and leaves the rest in place", async () => {
    await assert(
      property(nonEmptyItems, nat(), nat(), (values, first, second) => {
        const start = Math.min(first % values.length, second % values.length);
        const end = Math.max(first % values.length, second % values.length);
        const sorted = dualPivotQuickSort(values, byKey, start, end);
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

  it("clamps a range that exceeds the array", async () => {
    await assert(
      property(items, integer({ max: 0 }), nat(), (values, start, excess) => {
        expect(
          dualPivotQuickSort(values, byKey, start, values.length + excess),
        ).toEqual(dualPivotQuickSort(values, byKey));
      }),
    );
  });

  it("changes nothing when the range starts after its end", async () => {
    await assert(
      property(items, nat(), nat(), (values, position, distance) => {
        const end = position % (values.length + 1);
        expect(
          dualPivotQuickSort(values, byKey, end + 1 + distance, end),
        ).toEqual(values);
      }),
    );
  });

  it("orders the keys the same way for every insertion sort threshold from 1", async () => {
    await assert(
      property(items, integer({ min: 1, max: 250 }), (values, threshold) => {
        const sorted = dualPivotQuickSort(
          values,
          byKey,
          0,
          values.length - 1,
          threshold,
        );
        expect(keysOf(sorted)).toEqual(keysOf(values.toSorted(byKey)));
        expect(sorted.toSorted(byId)).toEqual(values);
      }),
    );
  });

  it("keeps every element even when NaN makes the order inconsistent", async () => {
    await assert(
      property(
        array(oneof(integer({ min: 0, max: 5 }), constant(Number.NaN)), {
          maxLength: 200,
          size: "max",
        }),
        (values) => {
          expect(dualPivotQuickSort(values).map(String).toSorted()).toEqual(
            values.map(String).toSorted(),
          );
        },
      ),
    );
  });

  // dualPivotQuickSort([1], undefined, 0, 0, 0) returns [undefined]: a range of
  // one element is partitioned and swapped with positions outside the array.
  it.fails("keeps every element when the insertion sort threshold is 0", async () => {
    await assert(
      property(array(integer(), { minLength: 1 }), (values) => {
        expect(
          dualPivotQuickSort(values, undefined, 0, values.length - 1, 0),
        ).toEqual(values.toSorted((a, b) => a - b));
      }),
      { examples: [[[1]]] },
    );
  });
});
