import { anything, array, assert, double, property } from "fast-check";

import { randomChoice } from "@/Random/randomChoice";

describe("randomChoice properties", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("gives every position the same share of an even source", async () => {
    await assert(
      property(array(anything(), { minLength: 1 }), (items) => {
        const choices = items.map((_, index) => {
          vi.spyOn(Math, "random").mockReturnValue(
            (index + 0.5) / items.length,
          );
          return randomChoice(items);
        });
        expect(choices).toEqual(items);
      }),
    );
  });

  it("returns an element for every value of the source", async () => {
    await assert(
      property(
        array(anything(), { minLength: 1 }),
        double({ min: 0, max: 1, maxExcluded: true, noNaN: true }),
        (items, random) => {
          vi.spyOn(Math, "random").mockReturnValue(random);
          const choice = randomChoice(items);
          expect(items.some((item) => Object.is(item, choice))).toBe(true);
        },
      ),
      { examples: [[["a", "b", "c"], 1 - 2 ** -53]] },
    );
  });
});
