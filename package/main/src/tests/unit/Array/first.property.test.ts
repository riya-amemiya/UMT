import { anything, array, assert, property } from "fast-check";

import { first } from "@/Array/first";

describe("first properties", () => {
  it("returns the element that starts the array whatever follows it", async () => {
    await assert(
      property(anything(), array(anything()), (head, tail) => {
        expect(first([head, ...tail])).toBe(head);
      }),
    );
  });

  it("leaves the array untouched", async () => {
    await assert(
      property(array(anything()), (values) => {
        const snapshot = values.slice();
        first(values);
        expect(values).toEqual(snapshot);
      }),
    );
  });
});
