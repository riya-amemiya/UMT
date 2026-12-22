import { assert, integer, property } from "fast-check";

import { mapRange } from "@/Math/mapRange";

const bound = integer({ min: -1_000_000, max: 1_000_000 });

describe("mapRange properties", () => {
  it("maps the input bounds to the output bounds", async () => {
    await assert(
      property(bound, bound, bound, bound, (inMin, inMax, outMin, outMax) => {
        expect(mapRange(inMin, inMin, inMax, outMin, outMax)).toBe(outMin);
        expect(mapRange(inMax, inMin, inMax, outMin, outMax)).toBe(
          inMin === inMax ? outMin : outMax,
        );
      }),
    );
  });

  it("preserves proportions within rounding error", async () => {
    await assert(
      property(
        bound,
        bound,
        bound,
        bound,
        bound,
        (value, inMin, inMax, outMin, outMax) => {
          const mapped = mapRange(value, inMin, inMax, outMin, outMax);
          const expected =
            inMin === inMax
              ? 0
              : ((value - inMin) * (outMax - outMin)) / (inMax - inMin);
          expect(Math.abs(mapped - outMin - expected)).toBeLessThanOrEqual(
            4 * Number.EPSILON * (Math.abs(outMin) + Math.abs(expected)),
          );
        },
      ),
    );
  });

  it("returns the value when both ranges are equal", async () => {
    await assert(
      property(bound, bound, bound, (value, min, max) => {
        expect(
          Math.abs(
            mapRange(value, min, max, min, max) - (min === max ? min : value),
          ),
        ).toBeLessThanOrEqual(
          4 * Number.EPSILON * (Math.abs(min) + Math.abs(value)),
        );
      }),
    );
  });
});
