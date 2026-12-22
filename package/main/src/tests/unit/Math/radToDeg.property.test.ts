import { assert, double, integer, oneof, property } from "fast-check";

import { degToRad } from "@/Math/degToRad";
import { radToDeg } from "@/Math/radToDeg";

const radians = oneof(
  integer(),
  double({ min: 1e-6, max: 1e6, noNaN: true }),
  double({ min: -1e6, max: -1e-6, noNaN: true }),
);

describe("radToDeg properties", () => {
  it("scales by 180 / pi within rounding error", async () => {
    await assert(
      property(radians, (x) => {
        const expected = (x * 180) / Math.PI;
        expect(Math.abs(radToDeg(x) - expected)).toBeLessThanOrEqual(
          8 * Number.EPSILON * Math.abs(expected),
        );
      }),
    );
  });

  it("is undone by degToRad within rounding error", async () => {
    await assert(
      property(integer(), (x) => {
        expect(Math.abs(degToRad(radToDeg(x)) - x)).toBeLessThanOrEqual(
          16 * Number.EPSILON * Math.abs(x),
        );
      }),
    );
  });

  // Returns 8.594366926962348e-9 for radToDeg(1.5e-7), because the exponent is
  // counted as decimal places; 0.000008594366926962348 is expected.
  it.fails("scales angles below 1e-6 radians", async () => {
    await assert(
      property(double({ min: 1e-100, max: 1e-6, noNaN: true }), (x) => {
        const expected = (x * 180) / Math.PI;
        expect(Math.abs(radToDeg(x) - expected)).toBeLessThanOrEqual(
          8 * Number.EPSILON * expected,
        );
      }),
      { examples: [[1.5e-7]] },
    );
  });
});
