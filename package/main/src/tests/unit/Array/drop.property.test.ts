import {
  anything,
  array,
  assert,
  constantFrom,
  integer,
  nat,
  property,
} from "fast-check";

import { drop } from "@/Array/drop";

const direction = constantFrom("left", "right", "between");

const arrayAndCount = array(anything()).chain((values) =>
  nat(values.length).map((count) => ({ values, count })),
);

describe("drop properties", () => {
  it("removes exactly n elements in every direction when n is at most the length", async () => {
    await assert(
      property(arrayAndCount, direction, ({ values, count }, side) => {
        expect(drop(values, count, side)).toHaveLength(values.length - count);
      }),
    );
  });

  it("keeps the last elements for left and the first elements for right", async () => {
    await assert(
      property(arrayAndCount, ({ values, count }) => {
        const removedLeft = values.slice(0, count);
        const removedRight = values.slice(values.length - count);
        expect([...removedLeft, ...drop(values, count, "left")]).toEqual(
          values,
        );
        expect([...drop(values, count, "right"), ...removedRight]).toEqual(
          values,
        );
      }),
    );
  });

  it("keeps a prefix and a suffix of nearly equal length for between", async () => {
    await assert(
      property(arrayAndCount, ({ values, count }) => {
        const kept = drop(
          values.map((_, index) => index),
          count,
          "between",
        );
        const prefix = kept.filter((value, index) => value === index);
        const suffix = kept.slice(prefix.length);
        expect(suffix).toEqual(
          suffix.map((_, index) => values.length - suffix.length + index),
        );
        if (count > 0) {
          expect(Math.abs(prefix.length - suffix.length)).toBeLessThanOrEqual(
            1,
          );
        }
      }),
    );
  });

  it("removes one element from the left by default", async () => {
    await assert(
      property(array(anything()), (values) => {
        expect(drop(values)).toEqual(values.slice(1));
      }),
    );
  });

  it("removes nothing when n is negative", async () => {
    await assert(
      property(
        array(anything()),
        integer({ max: -1 }),
        direction,
        (values, count, side) => {
          expect(drop(values, count, side)).toEqual(values);
        },
      ),
    );
  });

  it("returns an empty array when n exceeds the length for left", async () => {
    await assert(
      property(array(anything()), integer({ min: 1 }), (values, excess) => {
        expect(drop(values, values.length + excess, "left")).toEqual([]);
      }),
    );
  });

  // drop([1, 2, 3], 4, "right") returns [1, 2] instead of []: the end of the
  // slice becomes negative and counts from the end of the array.
  it.fails("returns an empty array when n exceeds the length for right", async () => {
    await assert(
      property(array(anything()), integer({ min: 1 }), (values, excess) => {
        expect(drop(values, values.length + excess, "right")).toEqual([]);
      }),
      { examples: [[[1, 2, 3], 1]] },
    );
  });

  // drop([1, 2, 3], 4, "between") returns [1, 2] instead of [], for the same
  // reason.
  it.fails("returns an empty array when n exceeds the length for between", async () => {
    await assert(
      property(array(anything()), integer({ min: 1 }), (values, excess) => {
        expect(drop(values, values.length + excess, "between")).toEqual([]);
      }),
      { examples: [[[1, 2, 3], 1]] },
    );
  });
});
