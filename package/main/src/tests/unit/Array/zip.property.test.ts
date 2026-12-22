import { anything, array, assert, property } from "fast-check";

import { zip } from "@/Array/zip";

const columns = array(array(anything()), { minLength: 1, maxLength: 4 });

describe("zip properties", () => {
  it("stops at the shortest array", async () => {
    await assert(
      property(columns, (arrays) => {
        expect(zip(...arrays)).toHaveLength(
          Math.min(...arrays.map((values) => values.length)),
        );
      }),
    );
  });

  it("holds the element of array j at position i in cell [i][j]", async () => {
    await assert(
      property(columns, (arrays) => {
        for (const [index, tuple] of zip(...arrays).entries()) {
          expect(tuple).toHaveLength(arrays.length);
          for (const [position, values] of arrays.entries()) {
            expect(tuple[position]).toBe(values[index]);
          }
        }
      }),
    );
  });

  it("depends only on the common prefix of the arrays", async () => {
    await assert(
      property(columns, (arrays) => {
        const zipped = zip(...arrays);
        expect(
          zip(...arrays.map((values) => values.slice(0, zipped.length))),
        ).toEqual(zipped);
      }),
    );
  });
});
