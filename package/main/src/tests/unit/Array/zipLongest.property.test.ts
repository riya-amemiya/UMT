import { anything, array, assert, property } from "fast-check";

import { zip } from "@/Array/zip";
import { zipLongest } from "@/Array/zipLongest";

const columns = array(array(anything()), { minLength: 1, maxLength: 4 });

describe("zipLongest properties", () => {
  it("keeps every element and pads the shorter arrays with undefined", async () => {
    await assert(
      property(columns, (arrays) => {
        const zipped = zipLongest(...arrays);
        expect(zipped).toHaveLength(
          Math.max(...arrays.map((values) => values.length)),
        );
        for (const [position, values] of arrays.entries()) {
          const column = zipped.map((tuple) => tuple[position]);
          expect(column.slice(0, values.length)).toEqual(values);
          expect(
            column.slice(values.length).every((value) => value === undefined),
          ).toBe(true);
        }
      }),
    );
  });

  it("starts with the tuples that zip returns", async () => {
    await assert(
      property(columns, (arrays) => {
        const zipped = zip(...arrays);
        expect(zipLongest(...arrays).slice(0, zipped.length)).toEqual(zipped);
      }),
    );
  });

  it("returns tuples as wide as the number of arrays", async () => {
    await assert(
      property(columns, (arrays) => {
        for (const tuple of zipLongest(...arrays)) {
          expect(tuple).toHaveLength(arrays.length);
        }
      }),
    );
  });
});
