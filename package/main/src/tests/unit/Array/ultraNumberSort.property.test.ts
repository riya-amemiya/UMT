import {
  array,
  assert,
  boolean,
  constantFrom,
  double,
  integer,
  oneof,
  property,
} from "fast-check";

import { ultraNumberSort } from "@/Array/ultraNumberSort";

// Typed arrays sort -0 before 0, which a comparison function cannot tell apart
const sortWithNaNLast = (values: number[], ascending: boolean) => {
  const numbers = Float64Array.from(
    values.filter((value) => !Number.isNaN(value)),
  ).sort();
  return [
    ...(ascending ? numbers : numbers.reverse()),
    ...values.filter((value) => Number.isNaN(value)),
  ];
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
          expect(ultraNumberSort(values, ascending)).toEqual(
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
          expect(ultraNumberSort(values, ascending)).toEqual(
            sortWithNaNLast(values, ascending),
          );
        },
      ),
    );
  });

  it("places NaN last in either direction", async () => {
    await assert(
      property(
        array(oneof(double(), integer()), {
          maxLength: 300,
          size: "max",
        }),
        boolean(),
        (values, ascending) => {
          expect(ultraNumberSort(values, ascending)).toEqual(
            sortWithNaNLast(values, ascending),
          );
        },
      ),
    );
  });

  it("places NaN last in either direction for two or three numbers", async () => {
    await assert(
      property(
        array(double(), { minLength: 2, maxLength: 3 }),
        boolean(),
        (values, ascending) => {
          expect(ultraNumberSort(values, ascending)).toEqual(
            sortWithNaNLast(values, ascending),
          );
        },
      ),
      {
        examples: [
          [[Number.NaN, 1], true],
          [[1, Number.NaN], false],
          [[2, Number.NaN, 1], true],
        ],
      },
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
          expect(ultraNumberSort(values, ascending)).toEqual(
            sortWithNaNLast(values, ascending),
          );
        },
      ),
    );
  });

  it("orders -0 and 0 like a typed array for every length", async () => {
    const zero = constantFrom(0, -0);
    await assert(
      property(
        oneof(
          array(oneof(zero, integer({ min: -9, max: 9 })), {
            maxLength: 300,
            size: "max",
          }),
          array(
            oneof(
              zero,
              double(),
              constantFrom(
                Number.NaN,
                Number.POSITIVE_INFINITY,
                Number.NEGATIVE_INFINITY,
              ),
            ),
            { maxLength: 300, size: "max" },
          ),
        ),
        boolean(),
        (values, ascending) => {
          expect(ultraNumberSort(values, ascending)).toEqual(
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
