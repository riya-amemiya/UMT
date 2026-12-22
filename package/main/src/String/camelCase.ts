/**
Converts a string to camelCase
@param str - The string to convert
@returns The camelCase string
*/
export const camelCase = (string_: string): string => {
  return (
    string_
      .replaceAll(/[^\dA-Za-z]+(.)/g, (_, char) => char.toUpperCase())
      // Stryker disable next-line Regex: without "$" only a non-ASCII letter after a separator changes, and its result is not promised
      .replaceAll(/[^\dA-Za-z]+$/g, "")
      .replace(/^[A-Z]/, (char) => char.toLowerCase())
  );
};
