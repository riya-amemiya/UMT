import { assert, double, integer, property } from "fast-check";

import { inverseLerp } from "@/Math/inverseLerp";
import { lerp } from "@/Math/lerp";

describe("inverseLerp properties", () => {
  it("maps start to 0 and end to 1", async () => {
    await assert(
      property(integer(), integer(), (start, end) => {
        expect(inverseLerp(start, end, start) + 0).toBe(0);
        expect(inverseLerp(start, end, end)).toBe(start === end ? 0 : 1);
      }),
    );
  });

  it("returns 0 for an empty range", async () => {
    await assert(
      property(
        double({ noNaN: true }),
        double({ noNaN: true }),
        (bound, value) => {
          expect(inverseLerp(bound, bound, value)).toBe(0);
        },
      ),
    );
  });

  it("is undone by lerp within rounding error", async () => {
    await assert(
      property(integer(), integer(), integer(), (start, end, value) => {
        const located = lerp(start, end, inverseLerp(start, end, value));
        expect(
          Math.abs(located - (start === end ? start : value)),
        ).toBeLessThanOrEqual(
          4 * Number.EPSILON * (Math.abs(start) + Math.abs(value)),
        );
      }),
    );
  });

  it("complements the factor when the range is reversed", async () => {
    await assert(
      property(integer(), integer(), integer(), (start, end, value) => {
        const forward = inverseLerp(start, end, value);
        const backward = inverseLerp(end, start, value);
        expect(
          Math.abs(forward + backward - (start === end ? 0 : 1)),
        ).toBeLessThanOrEqual(
          4 * Number.EPSILON * (Math.abs(forward) + Math.abs(backward)),
        );
      }),
    );
  });
});
