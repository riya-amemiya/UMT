import { assert, constantFrom, integer, nat, property } from "fast-check";

import { range } from "@/Array/range";

const start = integer({ min: -1_000_000, max: 1_000_000 });
const step = integer({ min: 1, max: 1000 });
const sign = constantFrom(1, -1);

describe("range properties", () => {
  it("contains every step from start up to but not including end", async () => {
    await assert(
      property(
        start,
        nat(5000),
        step,
        sign,
        (from, distance, size, direction) => {
          expect(
            range(from, from + direction * distance, direction * size),
          ).toEqual(
            Array.from(
              { length: Math.ceil(distance / size) },
              (_, index) => from + direction * index * size,
            ),
          );
        },
      ),
    );
  });

  it("starts at 0 with a step of 1 when only one bound is given", async () => {
    await assert(
      property(integer({ min: -100, max: 200 }), (end) => {
        expect(range(end)).toEqual([...new Array(Math.max(end, 0)).keys()]);
      }),
    );
  });

  it("is empty when the step is zero or points away from end", async () => {
    await assert(
      property(start, nat(), step, sign, (from, distance, size, direction) => {
        expect(range(from, from + direction * distance, 0)).toEqual([]);
        expect(
          range(from, from + direction * distance, -direction * size),
        ).toEqual([]);
      }),
    );
  });

  it("returns decimals without floating-point noise when end lies between two steps", async () => {
    await assert(
      property(
        integer({ min: -10_000, max: 10_000 }),
        integer({ min: 1, max: 100 }),
        integer({ min: 1, max: 100 }),
        sign,
        (from, length, size, direction) => {
          expect(
            range(
              from / 100,
              (from + direction * (length - 0.5) * size) / 100,
              (direction * size) / 100,
            ),
          ).toEqual(
            Array.from(
              { length },
              (_, index) => (from + direction * index * size) / 100,
            ),
          );
        },
      ),
    );
  });

  it("excludes end when a decimal step reaches it exactly", async () => {
    await assert(
      property(
        integer({ min: -10_000, max: 10_000 }),
        integer({ min: 1, max: 100 }),
        integer({ min: 1, max: 100 }),
        sign,
        constantFrom(8, 100),
        (from, length, size, direction, parts) => {
          expect(
            range(
              from / parts,
              (from + direction * length * size) / parts,
              (direction * size) / parts,
            ),
          ).toEqual(
            Array.from(
              { length },
              (_, index) => (from + direction * index * size) / parts,
            ),
          );
        },
      ),
      { examples: [[0, 10, 10, 1, 100]] },
    );
  });
});
