/**
Calculates the Levenshtein distance between two strings
Returns the minimum number of single-character edits (insertions, deletions, or substitutions)
@param string1 - First string to compare
@param string2 - Second string to compare
@returns The Levenshtein distance
*/
export const levenshteinDistance = (
  string1: string,
  string2: string,
): number => {
  if (string1 === string2) {
    return 0;
  }

  // Ensure short is the shorter string to minimize space complexity to O(min(N, M))
  // Stryker disable next-line ConditionalExpression,EqualityOperator: the distance is symmetric, a shorter row only saves memory
  const isFirstShorter = string1.length <= string2.length;
  const short = isFirstShorter ? string1 : string2;
  const long = isFirstShorter ? string2 : string1;
  const shortLength = short.length;
  const longLength = long.length;

  if (shortLength === 0) {
    return longLength;
  }

  // Create a single row array to store distances
  // We only need the current row and the previous diagonal value
  const row: number[] = [];

  // Initialize first row (0 to shortLength)
  for (let index = 0; index <= shortLength; index++) {
    row.push(index);
  }

  // Iterate through each character of the longer string (rows)
  for (let rowIndex = 1; rowIndex <= longLength; rowIndex++) {
    let previousDiagonal = row[0];
    row[0] = rowIndex;

    // eslint-disable-next-line unicorn/prefer-code-point
    const charCode = long.charCodeAt(rowIndex - 1);

    for (let colIndex = 1; colIndex <= shortLength; colIndex++) {
      const temporary = row[colIndex];
      // eslint-disable-next-line unicorn/prefer-code-point
      const cost = short.charCodeAt(colIndex - 1) === charCode ? 0 : 1;

      const deletion = row[colIndex] + 1;
      const insertion = row[colIndex - 1] + 1;
      const substitution = previousDiagonal + cost;

      row[colIndex] = Math.min(deletion, insertion, substitution);
      previousDiagonal = temporary;
    }
  }

  return row[shortLength];
};
