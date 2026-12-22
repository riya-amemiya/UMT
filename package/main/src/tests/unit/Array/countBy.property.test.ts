import {
  array,
  assert,
  func,
  integer,
  oneof,
  property,
  string as stringArbitrary,
} from "fast-check";

import { countBy } from "@/Array/countBy";

const key = oneof(stringArbitrary(), integer({ min: -3, max: 3 }));

describe("countBy properties", () => {
  it("counts every key as often as the iteratee returns it", async () => {
    await assert(
      property(array(key), (keys) => {
        const counts = countBy(keys, (value) => value);
        expect(new Set(Object.keys(counts))).toEqual(new Set(keys.map(String)));
        for (const [name, count] of Object.entries(counts)) {
          expect(count).toBe(
            keys.filter((value) => String(value) === name).length,
          );
        }
      }),
    );
  });

  it("counts add up to the length of the array", async () => {
    await assert(
      property(
        array(integer()),
        func<[number], string | number>(key),
        (values, iteratee) => {
          expect(
            Object.values(countBy(values, (value) => iteratee(value))).reduce(
              (total, count) => total + count,
              0,
            ),
          ).toBe(values.length);
        },
      ),
    );
  });

  it("passes the value, the index and the array to the iteratee", async () => {
    await assert(
      property(array(integer()), (values) => {
        const calls: unknown[][] = [];
        countBy(values, (...parameters) => {
          calls.push(parameters);
          return "key";
        });
        expect(calls).toEqual(
          values.map((value, index) => [value, index, values]),
        );
      }),
    );
  });
});
