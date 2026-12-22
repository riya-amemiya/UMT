import {
  anything,
  array,
  assert,
  boolean,
  func,
  property,
  tuple,
} from "fast-check";

import { partition } from "@/Array/partition";

describe("partition properties", () => {
  it("separates matching and other elements and keeps their order", async () => {
    await assert(
      property(
        array(anything()),
        func<[unknown], boolean>(boolean()),
        (values, matches) => {
          expect(partition(values, (value) => matches(value))).toEqual([
            values.filter((value) => matches(value)),
            values.filter((value) => !matches(value)),
          ]);
        },
      ),
    );
  });

  it("swaps the two arrays when the predicate is negated", async () => {
    await assert(
      property(array(tuple(anything(), boolean())), (values) => {
        const [pass, fail] = partition(values, ([, flag]) => flag);
        expect(partition(values, ([, flag]) => !flag)).toEqual([fail, pass]);
        expect(pass.length + fail.length).toBe(values.length);
      }),
    );
  });

  it("passes the value, the index and the array to the predicate", async () => {
    await assert(
      property(array(anything()), (values) => {
        const calls: unknown[][] = [];
        partition(values, (...parameters) => {
          calls.push(parameters);
          return true;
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
