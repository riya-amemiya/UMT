import { quickSort } from "@/Array/quickSort";

/**
Perform fuzzy string matching on an array of strings
@param query - The search query
@param items - Array of strings to search in
@param threshold - Similarity threshold (0-1) for matching (default: 0.6)
@returns Array of matching items with their similarity scores, sorted by best match
@example
fuzzySearch("hello", ["hello", "world", "helo", "help"]);
// [{ item: "hello", score: 1 }, { item: "helo", score: 0.8 }, { item: "help", score: 0.6 }]
*/
export const fuzzySearch = (
  query: string,
  items: string[],
  threshold = 0.6,
): { item: string; score: number }[] => {
  if (query.length === 0) {
    return [];
  }

  const results: { item: string; score: number }[] = [];
  const lowerQuery = query.toLowerCase();
  const queryLength = lowerQuery.length;

  // Reusable row array to avoid allocations
  // We allocate enough space for typical use cases or grow it if needed.
  // Using dynamic array instead of new Array() to satisfy linter
  // Stryker disable next-line ArrayDeclaration: every element is written before it is read
  const rowBuffer: number[] = [];

  for (const item of items) {
    const lowerItem = item.toLowerCase();
    const itemLength = lowerItem.length;
    const maxLength = Math.max(itemLength, queryLength);

    // The distance is at least the difference of the lengths
    if (1 - Math.abs(queryLength - itemLength) / maxLength < threshold) {
      continue;
    }

    // Inline Levenshtein with early exit
    // We want to transform lowerQuery -> lowerItem (or vice versa)
    // To minimize space, we use the shorter string for the columns (row array).
    // Stryker disable next-line ConditionalExpression,EqualityOperator: the distance is symmetric, a shorter row only saves memory
    const isQueryShorter = queryLength <= itemLength;
    const string1 = isQueryShorter ? lowerQuery : lowerItem;
    const string2 = isQueryShorter ? lowerItem : lowerQuery;
    const length1 = string1.length;
    const length2 = string2.length;

    // Initialize first row: 0, 1, 2, ..., length1
    for (let columnIndex = 0; columnIndex <= length1; columnIndex++) {
      rowBuffer[columnIndex] = columnIndex;
    }

    // Iterate through each character of string2 (rows)
    for (let rowIndex = 1; rowIndex <= length2; rowIndex++) {
      let previousDiagonal = rowBuffer[0];
      rowBuffer[0] = rowIndex;

      // eslint-disable-next-line unicorn/prefer-code-point
      const char2 = string2.charCodeAt(rowIndex - 1);
      let minDistanceInRow = rowIndex;

      for (let columnIndex = 1; columnIndex <= length1; columnIndex++) {
        const temporary = rowBuffer[columnIndex];
        // eslint-disable-next-line unicorn/prefer-code-point
        const cost = string1.charCodeAt(columnIndex - 1) === char2 ? 0 : 1;

        // min(deletion, insertion, substitution)
        // deletion: row[j] (from previous row)
        // insertion: row[j-1] (current row)
        // substitution: previousDiagonal + cost
        const deletion = rowBuffer[columnIndex] + 1;
        const insertion = rowBuffer[columnIndex - 1] + 1;
        const substitution = previousDiagonal + cost;

        const value = Math.min(deletion, insertion, substitution);

        rowBuffer[columnIndex] = value;
        previousDiagonal = temporary;
        minDistanceInRow = Math.min(minDistanceInRow, value);
      }

      // The distance is at least the minimum of any row, so the score below
      // stays under the threshold too
      if (1 - minDistanceInRow / maxLength < threshold) {
        break;
      }
    }

    const score = 1 - rowBuffer[length1] / maxLength;

    if (score < threshold) {
      continue;
    }

    results.push({ item, score });
  }

  return quickSort(results, (a, b) => b.score - a.score);
};
