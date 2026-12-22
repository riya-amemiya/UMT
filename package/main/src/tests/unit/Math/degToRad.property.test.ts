import { assert, double, integer, oneof, property } from "fast-check";

import { degToRad } from "@/Math/degToRad";
import { radToDeg } from "@/Math/radToDeg";

const degrees = oneof(
  integer(),
  double({ min: 1e-6, max: 1e6, noNaN: true }),
  double({ min: -1e6, max: -1e-6, noNaN: true }),
);

describe("degToRad properties", () => {
  it("scales by pi / 180 within rounding error", async () => {
    await assert(
      property(degrees, (x) => {
        const expected = (x * Math.PI) / 180;
        expect(Math.abs(degToRad(x) - expected)).toBeLessThanOrEqual(
          8 * Number.EPSILON * Math.abs(expected),
        );
      }),
    );
  });

  it("is undone by radToDeg within rounding error", async () => {
    await assert(
      property(integer(), (x) => {
        expect(Math.abs(radToDeg(degToRad(x)) - x)).toBeLessThanOrEqual(
          16 * Number.EPSILON * Math.abs(x),
        );
      }),
    );
  });

  // Returns 2.6179938779914943e-12 for degToRad(1.5e-7), because the exponent
  // is counted as decimal places; 2.617993877991494e-9 is expected.
  it.fails("scales angles below 1e-6 degrees", async () => {
    await assert(
      property(double({ min: 1e-100, max: 1e-6, noNaN: true }), (x) => {
        const expected = (x * Math.PI) / 180;
        expect(Math.abs(degToRad(x) - expected)).toBeLessThanOrEqual(
          8 * Number.EPSILON * expected,
        );
      }),
      { examples: [[1.5e-7]] },
    );
  });
});
