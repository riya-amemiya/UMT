import { assert, integer, property } from "fast-check";

import { deviationValue } from "@/Math/deviationValue";

const score = integer({ min: -1_000_000, max: 1_000_000 });
const deviation = integer({ min: 1, max: 1_000_000 });

describe("deviationValue properties", () => {
  it("adds ten points to 50 for every standard deviation above the mean", async () => {
    await assert(
      property(
        score,
        deviation,
        integer({ min: -1000, max: 1000 }),
        (mean, standardDeviation, steps) => {
          expect(
            deviationValue(
              mean + steps * standardDeviation,
              mean,
              standardDeviation,
            ),
          ).toBe(50 + 10 * steps);
        },
      ),
    );
  });

  it("is symmetric around 50 for values mirrored at the mean", async () => {
    await assert(
      property(score, score, deviation, (mean, distance, standardDeviation) => {
        const above = deviationValue(mean + distance, mean, standardDeviation);
        const below = deviationValue(mean - distance, mean, standardDeviation);
        expect(Math.abs(above + below - 100)).toBeLessThanOrEqual(
          4 * Number.EPSILON * (Math.abs(above) + Math.abs(below)),
        );
      }),
    );
  });

  it("does not decrease when the value increases", async () => {
    await assert(
      property(
        score,
        score,
        score,
        deviation,
        (x, y, mean, standardDeviation) => {
          expect(
            deviationValue(Math.max(x, y), mean, standardDeviation),
          ).toBeGreaterThanOrEqual(
            deviationValue(Math.min(x, y), mean, standardDeviation),
          );
        },
      ),
    );
  });
});
