import { array, assert, double, integer, oneof, property } from "fast-check";

import { weightedChoice } from "@/Random/weightedChoice";

const source = double({ min: 0, max: 1, maxExcluded: true, noNaN: true });

describe("weightedChoice properties", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("gives every item a share of an even source equal to its weight", async () => {
    await assert(
      property(
        array(integer({ min: -3, max: 6 }), { minLength: 1 }).filter(
          (weights) => weights.some((weight) => weight > 0),
        ),
        (weights) => {
          const items = weights.map((weight, value) => ({ value, weight }));
          const expected = weights.flatMap((weight, value) =>
            Array.from({ length: Math.max(0, weight) }, () => value),
          );
          const choices = expected.map((_, index) => {
            vi.spyOn(Math, "random").mockReturnValue(
              (index + 0.5) / expected.length,
            );
            return weightedChoice(items);
          });
          expect(choices).toEqual(expected);
        },
      ),
    );
  });

  it("never selects an item without a positive weight", async () => {
    await assert(
      property(
        array(
          oneof(
            double({ min: 1e-3, max: 1e3, noNaN: true }),
            double({ min: -1e3, max: 0, noNaN: true }),
          ),
          { minLength: 1 },
        ).filter((weights) => weights.some((weight) => weight > 0)),
        source,
        (weights, random) => {
          vi.spyOn(Math, "random").mockReturnValue(random);
          expect(
            weightedChoice(
              weights.map((weight) => ({ value: weight, weight })),
            ),
          ).toBeGreaterThan(0);
        },
      ),
      { examples: [[[0, 5, 0], 1 - 2 ** -53]] },
    );
  });

  it("throws without a positive weight", async () => {
    await assert(
      property(array(double({ max: 0 })), (weights) => {
        expect(() =>
          weightedChoice(weights.map((weight) => ({ value: weight, weight }))),
        ).toThrow(TypeError);
      }),
    );
  });

  it("returns the only item with a positive weight for any source", async () => {
    await assert(
      property(
        array(double({ min: -1e3, max: 0, noNaN: true })),
        double({ min: 1e-3, max: 1e3, noNaN: true }),
        array(double({ min: -1e3, max: 0, noNaN: true })),
        source,
        (before, weight, after, random) => {
          vi.spyOn(Math, "random").mockReturnValue(random);
          expect(
            weightedChoice([
              ...before.map((ignored) => ({ value: "no", weight: ignored })),
              { value: "yes", weight },
              ...after.map((ignored) => ({ value: "no", weight: ignored })),
            ]),
          ).toBe("yes");
        },
      ),
    );
  });
});
