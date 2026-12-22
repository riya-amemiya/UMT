import { anything, array, assert, property } from "fast-check";

import { pop } from "@/Array/pop";

describe("pop properties", () => {
  it("returns the element that ends the array whatever precedes it", async () => {
    await assert(
      property(array(anything()), anything(), (head, last) => {
        expect(pop([...head, last])).toBe(last);
      }),
    );
  });

  it("returns the same value as Array.prototype.pop without shortening the array", async () => {
    await assert(
      property(array(anything()), (values) => {
        const snapshot = values.slice();
        const result = pop(values);
        expect(values).toEqual(snapshot);
        expect(result).toBe(snapshot.pop());
      }),
    );
  });
});
