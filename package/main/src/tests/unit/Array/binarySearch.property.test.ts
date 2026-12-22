import { array, assert, double, property, uniqueArray } from "fast-check";

import { binarySearch } from "@/Array/binarySearch";

const sortedNumbers = array(double({ noNaN: true })).map((values) =>
  values.sort((a, b) => (a < b ? -1 : Number(a > b))),
);

describe("binarySearch properties", () => {
  it("returns an index that holds the target for every element", async () => {
    await assert(
      property(sortedNumbers, (values) => {
        for (const target of values) {
          expect(values[binarySearch(values, target)] === target).toBe(true);
        }
      }),
    );
  });

  it("returns -1 exactly when a linear scan finds nothing", async () => {
    await assert(
      property(sortedNumbers, double(), (values, target) => {
        expect(binarySearch(values, target) === -1).toBe(
          !values.some((value) => value === target),
        );
      }),
    );
  });

  it("agrees with indexOf when the elements are distinct", async () => {
    await assert(
      property(
        uniqueArray(double({ noNaN: true }), { comparator: "IsStrictlyEqual" }),
        double({ noNaN: true }),
        (values, other) => {
          const sorted = values.toSorted((a, b) => (a < b ? -1 : 1));
          for (const target of [...sorted, other]) {
            expect(binarySearch(sorted, target)).toBe(sorted.indexOf(target));
          }
        },
      ),
    );
  });
});
