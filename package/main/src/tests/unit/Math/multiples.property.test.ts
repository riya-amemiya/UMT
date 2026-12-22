import { assert, double, integer, nat, property } from "fast-check";

import { multiples } from "@/Math/multiples";

describe("multiples properties", () => {
  it("adds the base number once more for every element", async () => {
    await assert(
      property(integer(), nat(200), (x, n) => {
        let previous = 0;
        const result = multiples(x, n);
        for (const value of result) {
          expect(value - previous).toBe(x);
          previous = value;
        }
        expect(result).toHaveLength(n);
      }),
    );
  });

  it("is a prefix of every longer list", async () => {
    await assert(
      property(
        double({ noNaN: true, noDefaultInfinity: true }),
        nat(50),
        nat(50),
        (x, n, extra) => {
          expect(multiples(x, n + extra).slice(0, n)).toEqual(multiples(x, n));
        },
      ),
    );
  });

  it("scales the multiples of one", async () => {
    await assert(
      property(
        double({ noNaN: true, noDefaultInfinity: true }),
        nat(50),
        (x, n) => {
          expect(multiples(x, n)).toEqual(
            multiples(1, n).map((factor) => factor * x),
          );
        },
      ),
    );
  });
});
