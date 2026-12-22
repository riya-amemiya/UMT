import { assert, double, integer, nat, property } from "fast-check";

import { random } from "@/Math/random";

const bound = integer({ min: -(2 ** 40), max: 2 ** 40 });
const source = double({ min: 0, max: 1, maxExcluded: true, noNaN: true });

describe("random properties", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns an integer between both bounds", async () => {
    await assert(
      property(bound, nat(), source, (min, span, value) => {
        vi.spyOn(Math, "random").mockReturnValue(value);
        const result = random(min + span, min);
        expect(Number.isInteger(result)).toBe(true);
        expect(result).toBeGreaterThanOrEqual(min);
        expect(result).toBeLessThanOrEqual(min + span);
      }),
    );
  });

  it("splits the unit interval into equal parts for every integer in range", async () => {
    await assert(
      property(bound, nat(1_000_000), nat(), (min, span, position) => {
        const offset = position % (span + 1);
        vi.spyOn(Math, "random").mockReturnValue((offset + 0.5) / (span + 1));
        expect(random(min + span, min)).toBe(min + offset);
      }),
    );
  });

  it("uses 0 as the default minimum", async () => {
    await assert(
      property(nat(), source, (max, value) => {
        vi.spyOn(Math, "random").mockReturnValue(value);
        expect(random(max)).toBe(random(max, 0));
      }),
    );
  });
});
