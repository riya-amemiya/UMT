import { solveEquation } from "@/Math/solveEquation";

describe("solveEquation function", () => {
  it("should solve a 2x2 system of linear equations (case 1)", () => {
    // System:
    // x + y = 4
    // x + 2y = 10
    expect(
      solveEquation(
        [
          [1, 1],
          [1, 2],
        ],
        [4, 10],
      ),
    ).toEqual([-2, 6]);
  });

  it("should solve a 2x2 system of linear equations (case 2)", () => {
    // System:
    // x + 6y = 33
    // x + y = 8
    expect(
      solveEquation(
        [
          [1, 6],
          [1, 1],
        ],
        [33, 8],
      ),
    ).toEqual([3, 5]);
  });

  it("should solve a 3x3 system of linear equations", () => {
    // System:
    // 5x - 4y + 6z = 8
    // 7x - 6y + 10z = 14
    // 4x + 9y + 7z = 74
    expect(
      solveEquation(
        [
          [5, -4, 6],
          [7, -6, 10],
          [4, 9, 7],
        ],
        [8, 14, 74],
      ),
    ).toEqual([2, 5, 3]);
  });

  it("should not change the arguments", () => {
    const coefficients = [
      [1, 6],
      [2, 1],
    ];
    const rows = [...coefficients];
    const constants = [33, 11];
    expect(solveEquation(coefficients, constants)).toEqual([3, 5]);
    expect(coefficients).toEqual([
      [1, 6],
      [2, 1],
    ]);
    expect(coefficients[0]).toBe(rows[0]);
    expect(constants).toEqual([33, 11]);
  });

  it("should swap rows when a pivot is zero", () => {
    // System:
    // y = 3
    // x = 5
    expect(
      solveEquation(
        [
          [0, 1],
          [1, 0],
        ],
        [3, 5],
      ),
    ).toEqual([5, 3]);
  });

  it("should not take a row with a smaller element as the pivot", () => {
    // System:
    // x + y = 3
    // y = 1
    expect(
      solveEquation(
        [
          [1, 1],
          [0, 1],
        ],
        [3, 1],
      ),
    ).toEqual([2, 1]);
  });
});
