import { anything, array, assert, property } from "fast-check";

import { arraysJoin } from "@/Array/arraysJoin";

describe("arraysJoin properties", () => {
  it("equals the insertion-ordered set of all values", async () => {
    await assert(
      property(
        array(anything()),
        array(array(anything()), { maxLength: 4 }),
        (first, others) => {
          expect(arraysJoin(first, ...others)).toEqual([
            ...new Set([first, ...others].flat()),
          ]);
        },
      ),
    );
  });

  it("changes nothing when its own result is joined again", async () => {
    await assert(
      property(array(anything()), array(anything()), (first, second) => {
        const joined = arraysJoin(first, second);
        expect(arraysJoin(joined, first, second)).toEqual(joined);
      }),
    );
  });

  it("leaves the inputs untouched", async () => {
    await assert(
      property(array(anything()), array(anything()), (first, second) => {
        const snapshots = [first.slice(), second.slice()];
        arraysJoin(first, second);
        expect([first, second]).toEqual(snapshots);
      }),
    );
  });
});
