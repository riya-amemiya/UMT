/**
Splits a string into chunks of the specified length. Surrogate-pair safe,
so characters outside the Basic Multilingual Plane are not split.
A fractional length is rounded down, and a length below 1 is treated as 1.
@param {string} string_ - Input string
@param {number} length - Maximum length of each chunk
@returns {string[]} Array of string chunks
@example
splitByLength("abcdefg", 3); // ["abc", "def", "g"]
*/
export const splitByLength = (string_: string, length: number): string[] => {
  const chars = [...string_];
  const size = Math.max(1, Math.floor(length));
  const result: string[] = [];
  for (let index = 0; index < chars.length; index += size) {
    result.push(chars.slice(index, index + size).join(""));
  }
  return result;
};
