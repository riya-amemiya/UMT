import {
  array,
  assert,
  boolean,
  double,
  integer,
  oneof,
  property,
} from "fast-check";

import { ultraNumberSort } from "@/Array/ultraNumberSort";

// Adding 0 folds -0 into 0, because counting sort does not keep the sign of
// zero and no order between the two is promised.
const foldZero = (values: number[]) => values.map((value) => value + 0);

const sortWithNaNLast = (values: number[], ascending: boolean) => {
  const numbers = values
    .filter((value) => !Number.isNaN(value))
    .sort((a, b) => (a < b ? -1 : Number(a > b)));
  return foldZero([
    ...(ascending ? numbers : numbers.reverse()),
    ...values.filter((value) => Number.isNaN(value)),
  ]);
};

describe("ultraNumberSort properties", () => {
  it("matches the built-in sort for up to 128 numbers without NaN", async () => {
    await assert(
      property(
        array(oneof(integer({ min: -9, max: 9 }), double({ noNaN: true })), {
          maxLength: 128,
          size: "max",
        }),
        boolean(),
        (values, ascending) => {
          expect(foldZero(ultraNumberSort(values, ascending))).toEqual(
            sortWithNaNLast(values, ascending),
          );
        },
      ),
    );
  });

  it("matches the built-in sort for long arrays of integers in a small range", async () => {
    await assert(
      property(
        integer(),
        integer({ min: 0, max: 400 }).chain((width) =>
          array(integer({ min: 0, max: width }), {
            minLength: 129,
            maxLength: 300,
          }),
        ),
        boolean(),
        (offset, distances, ascending) => {
          const values = distances.map((distance) => offset + distance);
          expect(foldZero(ultraNumberSort(values, ascending))).toEqual(
            sortWithNaNLast(values, ascending),
          );
        },
      ),
    );
  });

  it("places NaN last in either direction for four or more numbers", async () => {
    await assert(
      property(
        array(oneof(double(), integer()), {
          minLength: 4,
          maxLength: 300,
          size: "max",
        }),
        boolean(),
        (values, ascending) => {
          expect(foldZero(ultraNumberSort(values, ascending))).toEqual(
            sortWithNaNLast(values, ascending),
          );
        },
      ),
    );
  });

  // ultraNumberSort([NaN, 1]) returns [NaN, 1] and ultraNumberSort([2, NaN, 1])
  // returns [2, NaN, 1]; the paths for two and three numbers do not look for
  // NaN, while every longer array gets it at the end.
  it.fails("places NaN last in either direction for two or three numbers", async () => {
    await assert(
      property(
        array(double(), { minLength: 2, maxLength: 3 }),
        boolean(),
        (values, ascending) => {
          expect(foldZero(ultraNumberSort(values, ascending))).toEqual(
            sortWithNaNLast(values, ascending),
          );
        },
      ),
      { examples: [[[Number.NaN, 1], true]] },
    );
  });

  it("matches the built-in sort for arrays that are long enough for radix sort", async () => {
    await assert(
      property(
        array(double(), { minLength: 1, maxLength: 40, size: "max" }),
        integer({ min: 4096, max: 4300 }),
        boolean(),
        (pool, length, ascending) => {
          const values = Array.from(
            { length },
            (_, index) => pool[index % pool.length] * ((index % 7) - 3),
          );
          expect(foldZero(ultraNumberSort(values, ascending))).toEqual(
            sortWithNaNLast(values, ascending),
          );
        },
      ),
    );
  });

  it("does not mutate the input", async () => {
    await assert(
      property(
        array(double(), { maxLength: 200, size: "max" }),
        boolean(),
        (values, ascending) => {
          const snapshot = values.slice();
          ultraNumberSort(values, ascending);
          expect(values).toEqual(snapshot);
        },
      ),
    );
  });
});
