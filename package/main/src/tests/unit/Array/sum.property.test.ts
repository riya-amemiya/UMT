import {
  array,
  assert,
  constantFrom,
  double,
  integer,
  nat,
  property,
  tuple,
} from "fast-check";

import { sum } from "@/Array/sum";

const cents = integer({ min: -1_000_000_000, max: 1_000_000_000 });

describe("sum properties", () => {
  it("adds integers like a plain loop", async () => {
    await assert(
      property(array(integer()), (values) => {
        let expected = 0;
        for (const value of values) {
          expected += value;
        }
        expect(sum(values)).toBe(expected);
      }),
    );
  });

  it("adds decimals without floating-point error", async () => {
    await assert(
      property(array(cents), (values) => {
        expect(sum(values.map((value) => value / 100))).toBe(sum(values) / 100);
      }),
    );
  });

  it("ignores the order of the decimals and the way they are split", async () => {
    await assert(
      property(array(cents), nat(), (values, position) => {
        const decimals = values.map((value) => value / 100);
        const split = position % (decimals.length + 1);
        expect(sum(decimals.toReversed())).toBe(sum(decimals));
        expect(
          sum([sum(decimals.slice(0, split)), sum(decimals.slice(split))]),
        ).toBe(sum(decimals));
      }),
    );
  });

  it("equals the exact sum for mixed precision", async () => {
    await assert(
      property(
        array(
          tuple(
            integer({ min: -100_000_000, max: 100_000_000 }),
            integer({ min: 0, max: 6 }),
          ),
          { maxLength: 20 },
        ),
        (parts) => {
          // Every part is an exact multiple of 1e-6, so BigInt gives the exact
          // total.
          let millionths = 0n;
          for (const [digits, places] of parts) {
            millionths += BigInt(digits) * 10n ** BigInt(6 - places);
          }
          expect(
            sum(parts.map(([digits, places]) => digits / 10 ** places)),
          ).toBe(Number(millionths) / 1e6);
        },
      ),
    );
  });

  it("returns the only element", async () => {
    await assert(
      property(
        double({ min: 1e-12, max: 1e6, noNaN: true }),
        constantFrom(1, -1),
        (magnitude, sign) => {
          const value = magnitude * sign;
          expect(Math.abs(sum([value]) - value)).toBeLessThanOrEqual(
            2 * Number.EPSILON * magnitude,
          );
        },
      ),
      { examples: [[1.5e-7, 1]] },
    );
  });
});
