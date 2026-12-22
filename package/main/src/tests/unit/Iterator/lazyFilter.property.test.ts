import { array, assert, boolean, func, integer, property } from "fast-check";

import { lazyFilter } from "@/Iterator/lazyFilter";

const predicate = func<[number, number], boolean>(boolean());

describe("lazyFilter properties", () => {
  it("yields what Array.prototype.filter returns for the same value and index", async () => {
    await assert(
      property(array(integer()), predicate, (values, matches) => {
        expect([
          ...lazyFilter(values.values(), (value, index) =>
            matches(value, index),
          ),
        ]).toEqual(values.filter((value, index) => matches(value, index)));
      }),
    );
  });

  it("pulls the source only up to the match that is requested", async () => {
    await assert(
      property(array(boolean()), (flags) => {
        let pulled = 0;
        function* source() {
          for (const flag of flags) {
            pulled++;
            yield flag;
          }
        }
        const matches = lazyFilter(source(), (flag) => flag);
        expect(pulled).toBe(0);
        for (const [index, flag] of flags.entries()) {
          if (flag) {
            expect(matches.next()).toEqual({ done: false, value: true });
            expect(pulled).toBe(index + 1);
          }
        }
        expect(matches.next().done).toBe(true);
        expect(pulled).toBe(flags.length);
      }),
    );
  });

  it("closes the source when the consumer stops early", async () => {
    await assert(
      property(array(integer(), { minLength: 1 }), (values) => {
        let closed = 0;
        function* source() {
          try {
            yield* values;
          } finally {
            closed++;
          }
        }
        for (const value of lazyFilter(source(), () => true)) {
          expect(value).toBe(values[0]);
          break;
        }
        expect(closed).toBe(1);
      }),
    );
  });
});
