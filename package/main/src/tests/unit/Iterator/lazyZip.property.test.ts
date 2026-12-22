import { anything, array, assert, integer, nat, property } from "fast-check";

import { zip } from "@/Array/zip";
import { lazyZip } from "@/Iterator/lazyZip";

const columns = array(array(anything()), { minLength: 1, maxLength: 4 });

describe("lazyZip properties", () => {
  it("yields the tuples that zip returns", async () => {
    await assert(
      property(columns, (arrays) => {
        expect([
          ...lazyZip(...arrays.map((values) => values.values())),
        ]).toEqual(zip(...arrays));
      }),
    );
  });

  it("pulls one value per source and request and closes the sources on return", async () => {
    await assert(
      property(
        integer({ min: 1, max: 4 }),
        integer({ min: 1, max: 20 }),
        (width, requested) => {
          const pulled = new Array<number>(width).fill(0);
          const closed = new Array<number>(width).fill(0);
          function* naturals(source: number) {
            try {
              while (true) {
                yield pulled[source]++;
              }
            } finally {
              closed[source]++;
            }
          }
          const tuples = lazyZip(...pulled.map((_, index) => naturals(index)));
          expect(pulled).toEqual(new Array(width).fill(0));
          for (let index = 0; index < requested; index++) {
            expect(tuples.next().value).toEqual(new Array(width).fill(index));
            expect(pulled).toEqual(new Array(width).fill(index + 1));
          }
          expect(closed).toEqual(new Array(width).fill(0));
          tuples.return();
          expect(closed).toEqual(new Array(width).fill(1));
        },
      ),
    );
  });

  it("closes every started source once when the shortest one is exhausted", async () => {
    await assert(
      property(array(nat(8), { minLength: 1, maxLength: 4 }), (lengths) => {
        const closed = lengths.map(() => 0);
        function* counter(source: number) {
          try {
            for (let value = 0; value < lengths[source]; value++) {
              yield value;
            }
          } finally {
            closed[source]++;
          }
        }
        const shortest = Math.min(...lengths);
        expect([
          ...lazyZip(...lengths.map((_, index) => counter(index))),
        ]).toHaveLength(shortest);
        // A generator that was never advanced has nothing to clean up.
        const started = shortest > 0 ? lengths.length : lengths.indexOf(0) + 1;
        expect(closed).toEqual(
          lengths.map((_, index) => Number(index < started)),
        );
      }),
    );
  });
});
