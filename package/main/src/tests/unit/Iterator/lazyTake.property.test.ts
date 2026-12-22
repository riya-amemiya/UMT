import { anything, array, assert, integer, nat, property } from "fast-check";

import { lazyTake } from "@/Iterator/lazyTake";

describe("lazyTake properties", () => {
  it("yields the first n values of the source", async () => {
    await assert(
      property(
        array(anything()),
        integer({ min: -3, max: 15 }),
        (values, count) => {
          expect([...lazyTake(values.values(), count)]).toEqual(
            values.slice(0, Math.max(count, 0)),
          );
        },
      ),
    );
  });

  it("pulls one value per request and at most one more to finish an endless source", async () => {
    await assert(
      property(nat(50), (count) => {
        let pulled = 0;
        let closed = 0;
        function* naturals() {
          try {
            while (true) {
              yield pulled++;
            }
          } finally {
            closed++;
          }
        }
        const taken = lazyTake(naturals(), count);
        expect(pulled).toBe(0);
        for (let index = 0; index < count; index++) {
          expect(taken.next()).toEqual({ done: false, value: index });
          expect(pulled).toBe(index + 1);
        }
        expect(taken.next().done).toBe(true);
        expect(pulled).toBeLessThanOrEqual(count + 1);
        expect(closed).toBe(1);
      }),
    );
  });

  it("takes the smaller count when it is nested", async () => {
    await assert(
      property(array(anything()), nat(15), nat(15), (values, outer, inner) => {
        expect([...lazyTake(lazyTake(values, inner), outer)]).toEqual([
          ...lazyTake(values, Math.min(outer, inner)),
        ]);
      }),
    );
  });
});
