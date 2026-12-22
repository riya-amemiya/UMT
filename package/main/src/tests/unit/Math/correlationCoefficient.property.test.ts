import {
  array,
  assert,
  constantFrom,
  integer,
  property,
  tuple,
} from "fast-check";

import { correlationCoefficient } from "@/Math/correlationCoefficient";

const coordinate = integer({ min: -1000, max: 1000 });
const points = array(tuple(coordinate, coordinate), {
  minLength: 2,
  maxLength: 20,
}).filter(
  (pairs) =>
    new Set(pairs.map(([x]) => x)).size > 1 &&
    new Set(pairs.map(([, y]) => y)).size > 1,
);

const exactCorrelation = (pairs: [number, number][]) => {
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  let sumYY = 0;
  for (const [x, y] of pairs) {
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
    sumYY += y * y;
  }
  return (
    (pairs.length * sumXY - sumX * sumY) /
    Math.sqrt(pairs.length * sumXX - sumX ** 2) /
    Math.sqrt(pairs.length * sumYY - sumY ** 2)
  );
};

describe("correlationCoefficient properties", () => {
  it("matches the integer sum formula", async () => {
    await assert(
      property(points, (pairs) => {
        expect(
          correlationCoefficient(
            pairs.map(([x]) => x),
            pairs.map(([, y]) => y),
          ),
        ).toBeCloseTo(exactCorrelation(pairs), 10);
      }),
    );
  });

  it("is symmetric in its arguments", async () => {
    await assert(
      property(points, (pairs) => {
        const x = pairs.map(([value]) => value);
        const y = pairs.map(([, value]) => value);
        expect(correlationCoefficient(x, y)).toBe(correlationCoefficient(y, x));
      }),
    );
  });

  it("is 1 or -1 for a linear relation depending on the sign of the slope", async () => {
    await assert(
      property(
        points,
        integer({ min: 1, max: 100 }),
        constantFrom(1, -1),
        coordinate,
        (pairs, slope, sign, intercept) => {
          const x = pairs.map(([value]) => value);
          expect(
            correlationCoefficient(
              x,
              x.map((value) => sign * slope * value + intercept),
            ),
          ).toBeCloseTo(sign, 10);
        },
      ),
    );
  });

  it("returns NaN when one side is constant or has fewer than two values", async () => {
    await assert(
      property(array(coordinate, { maxLength: 20 }), coordinate, (x, value) => {
        const constant = x.map(() => value);
        expect(correlationCoefficient(x, constant)).toBeNaN();
        expect(correlationCoefficient(constant, x)).toBeNaN();
      }),
    );
  });

  // Returns about 0.403 instead of 1 for [1.5e-7, 2.5e-7, 4.5e-7] against
  // [15, 25, 45], because average returns 0 for the small side.
  it.fails("does not depend on the scale of one side", async () => {
    await assert(
      property(points, integer({ min: 6, max: 12 }), (pairs, scale) => {
        expect(
          correlationCoefficient(
            pairs.map(([x]) => Number(`${x}e-${scale}`)),
            pairs.map(([, y]) => y),
          ),
        ).toBeCloseTo(exactCorrelation(pairs), 10);
      }),
      {
        examples: [
          [
            [
              [15, 15],
              [25, 25],
              [45, 45],
            ],
            8,
          ],
        ],
      },
    );
  });
});
