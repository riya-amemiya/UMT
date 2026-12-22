import { array, assert, boolean, integer, nat, property } from "fast-check";

import { checkFlagAlignment } from "@/Array/checkFlagAlignment";

const matrixOf = (rows: number, columns: number) =>
  array(
    array(
      boolean().map((flag) => ({ flag })),
      { minLength: columns, maxLength: columns },
    ),
    { minLength: rows, maxLength: rows },
  );

const squareMatrix = integer({ min: 1, max: 5 }).chain((size) =>
  matrixOf(size, size),
);

describe("checkFlagAlignment properties", () => {
  it("is true exactly when a row, a column or a diagonal is fully flagged", async () => {
    await assert(
      property(squareMatrix, (matrix) => {
        const size = matrix.length;
        const flaggedPerLine = new Map<string, number>();
        for (const [row, cells] of matrix.entries()) {
          for (const [column, cell] of cells.entries()) {
            const lines = [`row ${row}`, `column ${column}`];
            if (row === column) {
              lines.push("diagonal");
            }
            if (row + column === size - 1) {
              lines.push("anti-diagonal");
            }
            for (const line of cell.flag ? lines : []) {
              flaggedPerLine.set(line, (flaggedPerLine.get(line) ?? 0) + 1);
            }
          }
        }
        expect(checkFlagAlignment(matrix)).toBe(
          [...flaggedPerLine.values()].includes(size),
        );
      }),
    );
  });

  it("is unaffected by mirroring or transposing a square matrix", async () => {
    await assert(
      property(squareMatrix, (matrix) => {
        const expected = checkFlagAlignment(matrix);
        expect(checkFlagAlignment(matrix.toReversed())).toBe(expected);
        expect(checkFlagAlignment(matrix.map((row) => row.toReversed()))).toBe(
          expected,
        );
        expect(
          checkFlagAlignment(
            matrix.map((_, column) => matrix.map((row) => row[column])),
          ),
        ).toBe(expected);
      }),
    );
  });

  it("detects a full row or a full column in any rectangular matrix", async () => {
    await assert(
      property(
        integer({ min: 1, max: 5 }).chain((rows) =>
          integer({ min: 1, max: 5 }).chain((columns) =>
            matrixOf(rows, columns),
          ),
        ),
        nat(),
        (matrix, position) => {
          const fullRow = position % matrix.length;
          const fullColumn = position % matrix[0].length;
          expect(
            checkFlagAlignment(
              matrix.map((row, index) =>
                index === fullRow ? row.map(() => ({ flag: true })) : row,
              ),
            ),
          ).toBe(true);
          expect(
            checkFlagAlignment(
              matrix.map((row) => row.with(fullColumn, { flag: true })),
            ),
          ).toBe(true);
        },
      ),
    );
  });

  it("is false for a matrix without cells", async () => {
    await assert(
      property(integer({ min: 0, max: 5 }), (rows) => {
        expect(checkFlagAlignment(Array.from({ length: rows }, () => []))).toBe(
          false,
        );
      }),
    );
  });
});
