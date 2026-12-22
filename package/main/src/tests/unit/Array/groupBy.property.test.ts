import {
  array,
  assert,
  func,
  integer,
  oneof,
  property,
  string as stringArbitrary,
} from "fast-check";

import { groupBy } from "@/Array/groupBy";

const key = oneof(stringArbitrary(), integer({ min: -3, max: 3 }));
const keyFunction = func<[number], string | number>(key);

describe("groupBy properties", () => {
  it("puts each element in the group of its key and keeps the original order", async () => {
    await assert(
      property(array(integer()), keyFunction, (values, keyOf) => {
        const groups = groupBy(values, (value) => keyOf(value));
        expect(new Set(Object.keys(groups))).toEqual(
          new Set(values.map((value) => String(keyOf(value)))),
        );
        for (const [name, group] of Object.entries(groups)) {
          expect(group).toEqual(
            values.filter((value) => String(keyOf(value)) === name),
          );
        }
      }),
    );
  });

  it("loses and duplicates no element", async () => {
    await assert(
      property(array(integer()), keyFunction, (values, keyOf) => {
        expect(
          Object.values(groupBy(values, (value) => keyOf(value)))
            .flat()
            .sort((a, b) => a - b),
        ).toEqual(values.toSorted((a, b) => a - b));
      }),
    );
  });

  it("passes the value, the index and the array to the iteratee", async () => {
    await assert(
      property(array(integer()), (values) => {
        const calls: unknown[][] = [];
        groupBy(values, (...parameters) => {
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
