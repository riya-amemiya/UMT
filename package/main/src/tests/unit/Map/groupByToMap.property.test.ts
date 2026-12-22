import {
  anything,
  array,
  assert,
  constantFrom,
  integer,
  oneof,
  property,
  tuple,
} from "fast-check";

import { groupByToMap } from "@/Map/groupByToMap";

const sharedObject = {};
const key = oneof(
  integer({ min: 0, max: 3 }),
  constantFrom<unknown>(sharedObject, Number.NaN, "0", null, undefined),
);
const entries = array(tuple(key, anything()));

describe("groupByToMap properties", () => {
  it("puts each element in the group of its key and keeps the original order", async () => {
    await assert(
      property(entries, (values) => {
        const groups = groupByToMap(values, ([name]) => name);
        for (const [name, group] of groups) {
          expect(group).toEqual(
            values.filter(([other]) => Object.is(other, name)),
          );
        }
        expect([...groups.values()].flat()).toHaveLength(values.length);
      }),
    );
  });

  it("lists the keys in order of first occurrence", async () => {
    await assert(
      property(entries, (values) => {
        expect([...groupByToMap(values, ([name]) => name).keys()]).toEqual([
          ...new Set(values.map(([name]) => name)),
        ]);
      }),
    );
  });

  it("passes the value, the index and the array to the iteratee", async () => {
    await assert(
      property(entries, (values) => {
        const calls: unknown[][] = [];
        groupByToMap(values, (...parameters) => {
          calls.push(parameters);
          return "key";
        });
        expect(calls).toHaveLength(values.length);
        for (const [index, parameters] of calls.entries()) {
          expect(parameters[0]).toBe(values[index]);
          expect(parameters[1]).toBe(index);
          expect(parameters[2]).toBe(values);
        }
      }),
    );
  });
});
