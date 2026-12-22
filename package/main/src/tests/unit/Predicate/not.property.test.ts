import { anything, array, assert, boolean, func, property } from "fast-check";

import { not } from "@/Predicate/not";

describe("not properties", () => {
  it("returns the opposite result for the same arguments", async () => {
    await assert(
      property(
        func<unknown[], boolean>(boolean()),
        array(anything()),
        (predicate, values) => {
          expect(
            [predicate(...values), not(predicate)(...values)].toSorted(),
          ).toEqual([false, true]);
        },
      ),
    );
  });

  it("restores the predicate when applied twice", async () => {
    await assert(
      property(
        func<unknown[], boolean>(boolean()),
        array(anything()),
        (predicate, values) => {
          expect(not(not(predicate))(...values)).toBe(predicate(...values));
        },
      ),
    );
  });
});
