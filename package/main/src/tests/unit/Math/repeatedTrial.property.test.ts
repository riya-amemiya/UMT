import { assert, integer, nat, property } from "fast-check";

import { repeatedTrial } from "@/Math/repeatedTrial";

const probability = integer({ min: 1, max: 10 }).chain((y) =>
  nat(y).map((x) => ({ x, y })),
);

describe("repeatedTrial properties", () => {
  it("counts the outcomes with the requested number of successes", async () => {
    await assert(
      property(
        nat(5).chain((n) => nat(n).map((r) => ({ n, r }))),
        integer({ min: 1, max: 5 }).chain((y) => nat(y).map((x) => ({ x, y }))),
        ({ n, r }, p) => {
          const outcomes = p.y ** n;
          let matching = 0;
          for (let outcome = 0; outcome < outcomes; outcome++) {
            let successes = 0;
            for (let trial = 0; trial < n; trial++) {
              if (Math.floor(outcome / p.y ** trial) % p.y < p.x) {
                successes++;
              }
            }
            matching += successes === r ? 1 : 0;
          }
          const [numerator, denominator] = repeatedTrial(n, r, p);
          expect(numerator * outcomes).toBe(matching * denominator);
        },
      ),
    );
  });

  it("sums to one over every number of successes", async () => {
    await assert(
      property(integer({ min: 1, max: 8 }), probability, (n, p) => {
        let total = 0;
        for (let r = 0; r <= n; r++) {
          const [numerator, denominator] = repeatedTrial(n, r, p);
          total += (numerator * p.y ** n) / denominator;
        }
        expect(total).toBe(p.y ** n);
      }),
    );
  });

  it("returns a fraction in lowest terms", async () => {
    await assert(
      property(
        nat(8).chain((n) => nat(n).map((r) => ({ n, r }))),
        probability,
        ({ n, r }, p) => {
          let [divisor, other] = repeatedTrial(n, r, p);
          while (other !== 0) {
            [divisor, other] = [other, divisor % other];
          }
          expect(divisor).toBe(1);
        },
      ),
    );
  });
});
