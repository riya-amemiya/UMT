import { assert, boolean, func, integer, nat, property } from "fast-check";

import { rangeAdvance } from "@/Advance/rangeAdvance";

const start = integer({ min: -1_000_000, max: 1_000_000 });

describe("rangeAdvance properties", () => {
  it("lists the integers from start up to but not including end", async () => {
    await assert(
      property(start, nat(300), (from, length) => {
        expect(rangeAdvance(from, from + length)).toEqual(
          Array.from({ length }, (_, index) => from + index),
        );
      }),
    );
  });

  it("filters the full range with the conditional expression", async () => {
    await assert(
      property(
        start,
        nat(300),
        func<[number], boolean>(boolean()),
        (from, length, matches) => {
          expect(
            rangeAdvance(from, from + length, (value) => matches(value)),
          ).toEqual(
            rangeAdvance(from, from + length).filter((value) => matches(value)),
          );
        },
      ),
    );
  });

  it("is empty when end is not greater than start", async () => {
    await assert(
      property(start, nat(), (from, distance) => {
        expect(rangeAdvance(from, from - distance)).toEqual([]);
        expect(rangeAdvance(from, from - distance, () => true)).toEqual([]);
      }),
    );
  });

  it("excludes end when it is a whole number of steps from a decimal start", async () => {
    await assert(
      property(
        integer({ min: 0, max: 1000 }),
        integer({ min: 1, max: 50 }),
        (hundredths, length) => {
          const from = hundredths / 100;
          const end = (hundredths + length * 100) / 100;
          expect(rangeAdvance(from, end)).toHaveLength(length);
          expect(rangeAdvance(from, end, () => true)).toHaveLength(length);
        },
      ),
      { examples: [[1, 16]] },
    );
  });

  it("lists every step from a decimal start when end lies between two steps", async () => {
    await assert(
      property(
        integer({ min: 0, max: 1000 }),
        integer({ min: 1, max: 50 }),
        (hundredths, length) => {
          const from = hundredths / 100;
          expect(rangeAdvance(from, from + length - 0.5)).toEqual(
            Array.from(
              { length },
              (_, index) => (hundredths + index * 100) / 100,
            ),
          );
        },
      ),
    );
  });
});
