import { array, assert, double, integer, property } from "fast-check";

import { deviationValueSimple } from "@/Simple/Math/deviationValueSimple";

const score = integer({ min: 0, max: 1000 }).map((value) => value / 10);
const deviation = integer({ min: 1, max: 500 }).map((value) => value / 10);
const spreadScores = array(score, { minLength: 2, maxLength: 20 }).filter(
  (values) => new Set(values).size > 1,
);

describe("deviationValueSimple properties", () => {
  it("is 50 plus 10 for every standard deviation above the average", async () => {
    await assert(
      property(
        score,
        deviation,
        integer({ min: -50, max: 50 }),
        (average, standardDeviation, tenths) => {
          expect(
            deviationValueSimple(
              average + (standardDeviation * tenths) / 10,
              average,
              standardDeviation,
            ),
          ).toBeCloseTo(50 + tenths, 8);
        },
      ),
    );
  });

  it("scores the group itself with mean 50 and standard deviation 10", async () => {
    await assert(
      property(spreadScores, (values) => {
        let total = 0;
        let squares = 0;
        for (const value of values) {
          const result = deviationValueSimple(value, values) - 50;
          total += result;
          squares += result ** 2;
        }
        expect(total / values.length).toBeCloseTo(0, 8);
        expect(Math.sqrt(squares / values.length)).toBeCloseTo(10, 8);
      }),
    );
  });

  it("is unaffected by moving and scaling the value together with the group", async () => {
    await assert(
      property(
        score,
        spreadScores,
        integer({ min: -100, max: 100 }),
        integer({ min: 1, max: 10 }),
        (value, values, offset, factor) => {
          const transform = (other: number) =>
            Math.round((other * factor + offset) * 10) / 10;
          expect(
            deviationValueSimple(transform(value), values.map(transform)),
          ).toBeCloseTo(deviationValueSimple(value, values), 5);
        },
      ),
    );
  });

  it("is 50 for any value when the given standard deviation is 0", async () => {
    await assert(
      property(double(), double(), (value, average) => {
        expect(deviationValueSimple(value, average, 0)).toBe(50);
      }),
    );
  });

  it("is 50 for any value when every score is the same integer", async () => {
    await assert(
      property(
        double(),
        integer(),
        integer({ min: 1, max: 20 }),
        (value, same, length) => {
          expect(
            deviationValueSimple(value, new Array(length).fill(same)),
          ).toBe(50);
        },
      ),
    );
  });

  // deviationValueSimple(60, [4.8]) returns 552000000000000060 instead of 50:
  // the computed average is 4.800000000000001, so the spread is not quite zero.
  it.fails("is 50 for any value when every score is the same decimal", async () => {
    await assert(
      property(
        score,
        score,
        integer({ min: 1, max: 20 }),
        (value, same, length) => {
          expect(
            deviationValueSimple(value, new Array(length).fill(same)),
          ).toBe(50);
        },
      ),
      { examples: [[60, 4.8, 1]] },
    );
  });

  // deviationValueSimple(0.002, [0.001, 0.002]) returns 50 instead of 60: the
  // squared differences (2.5e-7) are lost, so the spread looks like zero.
  it.fails("gives two different scores 40 and 60 however close they are", async () => {
    await assert(
      property(
        integer({ min: 1, max: 1000 }),
        integer({ min: 1, max: 1000 }),
        (low, distance) => {
          const values = [low / 1000, (low + distance) / 1000];
          expect(deviationValueSimple(values[0], values)).toBeCloseTo(40, 6);
          expect(deviationValueSimple(values[1], values)).toBeCloseTo(60, 6);
        },
      ),
      { examples: [[1, 1]] },
    );
  });

  it("throws a TypeError for a single average without a standard deviation", async () => {
    await assert(
      property(score, score, (value, average) => {
        expect(() =>
          // @ts-expect-error the overloads require a standard deviation here
          deviationValueSimple(value, average),
        ).toThrow(TypeError);
      }),
    );
  });
});
