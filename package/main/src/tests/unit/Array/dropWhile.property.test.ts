import { array, assert, boolean, func, integer, property } from "fast-check";

import { dropWhile } from "@/Array/dropWhile";
import { takeWhile } from "@/Array/takeWhile";

const predicate = func<[number], boolean>(boolean());

describe("dropWhile properties", () => {
  it("returns what takeWhile leaves behind", async () => {
    await assert(
      property(array(integer()), predicate, (values, matches) => {
        expect([
          ...takeWhile(values, (value) => matches(value)),
          ...dropWhile(values, (value) => matches(value)),
        ]).toEqual(values);
      }),
    );
  });

  it("removes a longest matching prefix and nothing else", async () => {
    await assert(
      property(array(integer()), predicate, (values, matches) => {
        const rest = dropWhile(values, (value) => matches(value));
        const removed = values.slice(0, values.length - rest.length);
        expect(rest).toEqual(values.slice(removed.length));
        expect(removed.every((value) => matches(value))).toBe(true);
        expect(rest.slice(0, 1).some((value) => matches(value))).toBe(false);
      }),
    );
  });

  it("calls the predicate up to the first failure with value, index and array", async () => {
    await assert(
      property(array(integer()), predicate, (values, matches) => {
        const calls: unknown[][] = [];
        const rest = dropWhile(values, (...parameters) => {
          calls.push(parameters);
          return matches(parameters[0]);
        });
        expect(calls).toEqual(
          values
            .slice(0, values.length - rest.length + 1)
            .map((value, index) => [value, index, values]),
        );
      }),
    );
  });
});
