import { assert, double, property, tuple } from "fast-check";

import { clamp } from "@/Math/clamp";

const range = tuple(double({ noNaN: true }), double({ noNaN: true })).map(
  ([x, y]) => (x <= y ? { min: x, max: y } : { min: y, max: x }),
);

describe("clamp properties", () => {
  it("returns a value inside the range", async () => {
    await assert(
      property(double({ noNaN: true }), range, (value, { min, max }) => {
        const clamped = clamp(value, min, max);
        expect(clamped).toBeGreaterThanOrEqual(min);
        expect(clamped).toBeLessThanOrEqual(max);
      }),
    );
  });

  it("changes the value only when it is outside the range", async () => {
    await assert(
      property(double({ noNaN: true }), range, (value, { min, max }) => {
        expect(clamp(value, min, max) === value).toBe(
          value >= min && value <= max,
        );
      }),
    );
  });

  it("returns the nearest bound for a value outside the range", async () => {
    await assert(
      property(double({ noNaN: true }), range, (value, { min, max }) => {
        const clamped = clamp(value, min, max);
        if (value < min) {
          expect(clamped === min).toBe(true);
        }
        if (value > max) {
          expect(clamped === max).toBe(true);
        }
      }),
    );
  });
});
