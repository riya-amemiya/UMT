import {
  array,
  assert,
  integer,
  property,
  shuffledSubarray,
  tuple,
} from "fast-check";

import { solveEquation } from "@/Math/solveEquation";

const evaluate = (row: number[], solution: number[]) => {
  let total = 0;
  for (const [index, coefficient] of row.entries()) {
    total += coefficient * solution[index];
  }
  return total;
};

// Diagonally dominant rows have a unique solution in any order.
const solvableSystem = integer({ min: 1, max: 4 }).chain((size) =>
  tuple(
    array(
      array(integer({ min: -9, max: 9 }), { minLength: size, maxLength: size }),
      { minLength: size, maxLength: size },
    ),
    array(integer({ min: -1000, max: 1000 }), {
      minLength: size,
      maxLength: size,
    }),
    shuffledSubarray([...new Array<number>(size).keys()], { minLength: size }),
  ).map(([entries, tenths, order]) => {
    const coefficients = entries.map((row, index) => {
      let sum = 1;
      for (const entry of row) {
        sum += Math.abs(entry);
      }
      return row.with(index, row[index] < 0 ? -sum : sum);
    });
    return { coefficients: order.map((index) => coefficients[index]), tenths };
  }),
);

describe("solveEquation properties", () => {
  it("recovers a solution with one decimal place", async () => {
    await assert(
      property(solvableSystem, ({ coefficients, tenths }) => {
        const solution = solveEquation(
          coefficients.map((row) => [...row]),
          coefficients.map((row) => evaluate(row, tenths) / 10),
        );
        // Adding 0 turns -0 into 0.
        expect(solution.map((value) => value + 0)).toEqual(
          tenths.map((value) => value / 10),
        );
      }),
    );
  });

  it("does not depend on the order of the equations", async () => {
    await assert(
      property(solvableSystem, ({ coefficients, tenths }) => {
        const constants = coefficients.map((row) => evaluate(row, tenths));
        const forward = solveEquation(
          coefficients.map((row) => [...row]),
          [...constants],
        );
        const backward = solveEquation(
          coefficients.map((row) => [...row]).toReversed(),
          constants.toReversed(),
        );
        expect(forward.map((value) => value + 0)).toEqual(
          backward.map((value) => value + 0),
        );
      }),
    );
  });

  // Returns [1, 2] for 30000000x + y = 30000001 and x + y = 2, because the
  // elimination factor prints as "3.3333333333333334e-8" and is multiplied
  // wrongly; [1, 1] is expected.
  it.fails("solves systems whose coefficients differ by more than six orders of magnitude", async () => {
    const unknown = integer({ min: -100, max: 100 });
    await assert(
      property(
        integer({ min: 10_000_000, max: 100_000_000 }),
        unknown,
        unknown,
        (coefficient, x, y) => {
          const solution = solveEquation(
            [
              [coefficient, 1],
              [1, 1],
            ],
            [coefficient * x + y, x + y],
          );
          expect(solution.map((value) => value + 0)).toEqual([x, y]);
        },
      ),
      { examples: [[30_000_000, 1, 1]] },
    );
  });
});
