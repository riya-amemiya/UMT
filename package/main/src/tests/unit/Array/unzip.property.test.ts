import { anything, array, assert, integer, property } from "fast-check";

import { unzip } from "@/Array/unzip";
import { zip } from "@/Array/zip";

const matrix = integer({ min: 1, max: 5 }).chain((width) =>
  array(array(anything(), { minLength: width, maxLength: width }), {
    minLength: 1,
    maxLength: 8,
  }),
);

describe("unzip properties", () => {
  it("is undone by zip and undoes zip", async () => {
    await assert(
      property(matrix, (rows) => {
        expect(zip(...unzip(rows))).toEqual(rows);
        expect(unzip(zip(...rows))).toEqual(rows);
      }),
    );
  });

  it("returns one column per position of the shortest tuple", async () => {
    await assert(
      property(
        array(array(anything()), { minLength: 1, maxLength: 8 }),
        (rows) => {
          const columns = unzip(rows);
          expect(columns).toHaveLength(
            Math.min(...rows.map((row) => row.length)),
          );
          for (const [position, column] of columns.entries()) {
            expect(column).toHaveLength(rows.length);
            for (const [index, value] of column.entries()) {
              expect(value).toBe(rows[index][position]);
            }
          }
        },
      ),
    );
  });
});
