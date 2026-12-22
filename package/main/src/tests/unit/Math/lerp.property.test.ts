import { assert, double, integer, property } from "fast-check";

import { lerp } from "@/Math/lerp";

const factor = double({ min: 0, max: 1, noNaN: true });

describe("lerp properties", () => {
  it("returns start at 0 and end at 1", async () => {
    await assert(
      property(integer(), integer(), (start, end) => {
        expect(lerp(start, end, 0)).toBe(start);
        expect(lerp(start, end, 1)).toBe(end);
      }),
    );
  });

  it("moves by the same step for every unit of the factor", async () => {
    await assert(
      property(
        integer(),
        integer(),
        integer({ min: -1000, max: 1000 }),
        (start, end, steps) => {
          expect(lerp(start, end, steps + 1) - lerp(start, end, steps)).toBe(
            end - start,
          );
        },
      ),
    );
  });

  it("stays between the bounds and moves towards end as the factor grows", async () => {
    await assert(
      property(integer(), integer(), factor, factor, (start, end, t, u) => {
        const [near, far] = [
          lerp(start, end, Math.min(t, u)),
          lerp(start, end, Math.max(t, u)),
        ];
        const direction = Math.sign(end - start);
        expect(near * direction).toBeGreaterThanOrEqual(start * direction);
        expect(far * direction).toBeGreaterThanOrEqual(near * direction);
        expect(far * direction).toBeLessThanOrEqual(end * direction);
      }),
    );
  });

  it("adds up to both bounds for complementary factors", async () => {
    await assert(
      property(integer(), integer(), factor, (start, end, t) => {
        expect(
          Math.abs(
            lerp(start, end, t) + lerp(start, end, 1 - t) - (start + end),
          ),
        ).toBeLessThanOrEqual(
          8 * Number.EPSILON * (Math.abs(start) + Math.abs(end)),
        );
      }),
    );
  });
});
