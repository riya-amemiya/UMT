import {
  anything,
  array,
  assert,
  func,
  integer,
  nat,
  property,
} from "fast-check";

import { lazyMap } from "@/Iterator/lazyMap";

describe("lazyMap properties", () => {
  it("yields what Array.prototype.map returns for the same value and index", async () => {
    await assert(
      property(
        array(integer()),
        func<[number, number], unknown>(anything()),
        (values, transform) => {
          expect([
            ...lazyMap(values.values(), (value, index) =>
              transform(value, index),
            ),
          ]).toEqual(values.map((value, index) => transform(value, index)));
        },
      ),
    );
  });

  it("composes like the composition of the mapping functions", async () => {
    await assert(
      property(
        array(integer()),
        func<[number], number>(integer()),
        func<[number], number>(integer()),
        (values, first, second) => {
          expect([
            ...lazyMap(
              lazyMap(values, (value) => first(value)),
              (value) => second(value),
            ),
          ]).toEqual([...lazyMap(values, (value) => second(first(value)))]);
        },
      ),
    );
  });

  it("pulls and maps one value per request from an endless source", async () => {
    await assert(
      property(nat(50), (requested) => {
        let pulled = 0;
        let mapped = 0;
        function* naturals() {
          while (true) {
            yield pulled++;
          }
        }
        const doubled = lazyMap(naturals(), (value) => {
          mapped++;
          return value * 2;
        });
        expect([pulled, mapped]).toEqual([0, 0]);
        for (let index = 0; index < requested; index++) {
          expect(doubled.next()).toEqual({ done: false, value: index * 2 });
          expect([pulled, mapped]).toEqual([index + 1, index + 1]);
        }
      }),
    );
  });
});
