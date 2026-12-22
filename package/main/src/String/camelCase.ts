/**
Converts a string to camelCase.
Characters other than ASCII letters and digits are separators, as in kebabCase:
they are dropped and the letter after them is capitalized.
@param str - The string to convert
@returns The camelCase string
@example
camelCase("hello-world"); // "helloWorld"
camelCase("a-ß"); // "a"
*/
export const camelCase = (string_: string): string =>
  string_
    // Stryker disable next-line Regex: without "+" the result is the same, a run of separators only takes longer
    .replaceAll(/[^\dA-Za-z]+([a-z]?)/g, (_, char: string) =>
      char.toUpperCase(),
    )
    .replace(/^[A-Z]/, (char) => char.toLowerCase());
