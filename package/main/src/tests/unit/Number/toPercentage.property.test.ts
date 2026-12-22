import {
  assert,
  constantFrom,
  double,
  integer,
  nat,
  property,
} from "fast-check";

import { toPercentage } from "@/Number/toPercentage";

const total = integer().filter((value) => value !== 0);

describe("toPercentage properties", () => {
  it("is the ratio times one hundred to within half of the last decimal place", async () => {
    await assert(
      property(integer(), total, nat(6), (value, whole, decimals) => {
        const exact = (value * 100) / whole;
        expect(
          Math.abs(toPercentage(value, whole, decimals) - exact),
        ).toBeLessThanOrEqual(
          0.5 * 10 ** -decimals + 8 * Number.EPSILON * Math.abs(exact),
        );
      }),
    );
  });

  it("has at most the requested number of decimals, two by default", async () => {
    await assert(
      property(
        integer({ min: -1_000_000, max: 1_000_000 }),
        total,
        nat(4),
        (value, whole, decimals) => {
          const percentage = toPercentage(value, whole, decimals);
          expect(Number(percentage.toFixed(decimals))).toBe(percentage + 0);
          expect(toPercentage(value, whole)).toBe(
            toPercentage(value, whole, 2),
          );
        },
      ),
    );
  });

  it("returns the percentage a part was built from", async () => {
    await assert(
      property(
        integer({ min: -10_000, max: 10_000 }),
        integer({ min: 1, max: 1_000_000 }),
        (percentage, hundredths) => {
          expect(
            toPercentage(percentage * hundredths, hundredths * 100) + 0,
          ).toBe(percentage);
        },
      ),
    );
  });

  it("returns 0 when the total is 0", async () => {
    await assert(
      property(
        double(),
        constantFrom(0, -0),
        nat(6),
        (value, zero, decimals) => {
          expect(toPercentage(value, zero, decimals)).toBe(0);
        },
      ),
    );
  });
});
