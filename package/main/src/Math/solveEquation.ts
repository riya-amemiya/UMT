import { addition } from "./addition";
import { division } from "./division";
import { multiplication } from "./multiplication";
import { roundOf } from "./roundOf";
import { subtract } from "./subtract";
/**
Solves a system of linear equations using Gaussian elimination
@param {number[][]} coefficients Matrix of coefficients
@param {number[]} constants Vector of constants
@returns {number[]} Solution vector
@example
// Solves the system:
// x + y = 4
// x + 2y = 10
solveEquation([
  [1, 1],
  [1, 2]
], [4, 10]); // returns [-2, 6]
@description
Uses Gaussian elimination with partial pivoting to solve a system of linear equations.
The solution is rounded to 1 decimal place. The arguments are not changed.
*/
export const solveEquation = (
  coefficients: number[][],
  constants: number[],
): number[] => {
  const n = constants.length;
  const matrix = coefficients.map((row) => [...row]);
  const values = [...constants];
  for (let index = 0; index < n; index++) {
    // Find the max element in the column (partial pivoting)
    let maxElement = Math.abs(matrix[index][index]);
    let maxRow = index;
    for (let row = index + 1; row < n; row++) {
      // Stryker disable next-line EqualityOperator: any row with the largest element is a valid pivot
      if (Math.abs(matrix[row][index]) <= maxElement) {
        continue;
      }

      maxElement = Math.abs(matrix[row][index]);
      maxRow = row;
    }

    // Swap the row with the max element to the top of the matrix
    const pivotRow = matrix[maxRow];
    matrix[maxRow] = matrix[index];
    matrix[index] = pivotRow;

    const pivotValue = values[maxRow];
    values[maxRow] = values[index];
    values[index] = pivotValue;

    // Perform elimination on the rows below
    for (let row = index + 1; row < n; row++) {
      const factor = division(matrix[row][index], matrix[index][index]);

      values[row] = subtract(
        values[row],
        multiplication(factor, values[index]),
      );

      // Stryker disable next-line EqualityOperator: a column past the end is never read
      for (let col = index; col < n; col++) {
        matrix[row][col] = subtract(
          matrix[row][col],
          multiplication(factor, matrix[index][col]),
        );
      }
    }
  }
  // Stryker disable next-line ArrayDeclaration: the length only reserves memory
  const solution = new Array<number>(n);
  let solutionWrite = 0;

  // Back substitute to find the solution
  for (let row = n - 1; row >= 0; row--) {
    let sum = 0;
    for (let col = row + 1; col < n; col++) {
      sum = addition(
        sum,
        multiplication(matrix[row][col], solution[n - col - 1]),
      );
    }

    solution[solutionWrite++] = division(
      subtract(values[row], sum),
      matrix[row][row],
    );
  }

  // Return the solution vector with values rounded to 1 decimal place
  // Stryker disable next-line ArrayDeclaration: the length only reserves memory
  const result = new Array<number>(n);
  for (let index = 0; index < n; index++) {
    result[index] = roundOf(solution[n - 1 - index], 1);
  }
  return result;
};
