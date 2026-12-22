import { assert, double, integer, property } from "fast-check";

import { randomBoolean } from "@/Random/randomBoolean";

const source = double({ min: 0, max: 1, maxExcluded: true, noNaN: true });

describe("randomBoolean properties", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns true for exactly the given share of an even source", async () => {
    await assert(
      property(
        integer({ min: 1, max: 100 }),
        integer({ min: 0, max: 100 }),
        (count, wanted) => {
          const share = Math.min(count, wanted);
          const results = Array.from({ length: count }, (_, index) => {
            vi.spyOn(Math, "random").mockReturnValue(index / count);
            return randomBoolean(share / count);
          });
          expect(results.filter(Boolean)).toHaveLength(share);
        },
      ),
    );
  });

  it("is always true for probability 1 and always false for 0", async () => {
    await assert(
      property(source, (random) => {
        vi.spyOn(Math, "random").mockReturnValue(random);
        expect(randomBoolean(1)).toBe(true);
        expect(randomBoolean(0)).toBe(false);
      }),
    );
  });

  it("defaults to probability 0.5", async () => {
    await assert(
      property(source, (random) => {
        vi.spyOn(Math, "random").mockReturnValue(random);
        expect(randomBoolean()).toBe(randomBoolean(0.5));
      }),
    );
  });
});
