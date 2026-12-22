import { array, assert, boolean, func, integer, property } from "fast-check";

import { takeWhile } from "@/Array/takeWhile";

const predicate = func<[number], boolean>(boolean());

describe("takeWhile properties", () => {
  it("returns the longest prefix whose elements all match", async () => {
    await assert(
      property(array(integer()), predicate, (values, matches) => {
        const taken = takeWhile(values, (value) => matches(value));
        expect(taken).toEqual(values.slice(0, taken.length));
        expect(taken.every((value) => matches(value))).toBe(true);
        expect(
          values
            .slice(taken.length, taken.length + 1)
            .some((value) => matches(value)),
        ).toBe(false);
      }),
    );
  });

  it("returns a full copy when every element matches", async () => {
    await assert(
      property(array(integer()), (values) => {
        const taken = takeWhile(values, () => true);
        expect(taken).toEqual(values);
        expect(taken).not.toBe(values);
      }),
    );
  });

  it("calls the predicate up to the first failure with value, index and array", async () => {
    await assert(
      property(array(integer()), predicate, (values, matches) => {
        const calls: unknown[][] = [];
        const taken = takeWhile(values, (...parameters) => {
          calls.push(parameters);
          return matches(parameters[0]);
        });
        expect(calls).toEqual(
          values
            .slice(0, taken.length + 1)
            .map((value, index) => [value, index, values]),
        );
      }),
    );
  });
});
