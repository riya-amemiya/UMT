/**
Converts a string to kebab-case.
Characters other than ASCII letters and digits are separators.
@param str - The string to convert
@returns The kebab-case string
*/
export const kebabCase = (string_: string): string => {
  return (
    string_
      // Insert dash between lowercase and uppercase
      .replaceAll(/([a-z])([A-Z])/g, "$1-$2")
      // Insert dash between sequences of uppercase letters and following lowercase
      .replaceAll(/([A-Z])([A-Z][a-z])/g, "$1-$2")
      // Replace each run of other characters, including dashes, with one dash
      .replaceAll(/[^\dA-Za-z]+/g, "-")
      // Remove leading and trailing dashes
      .replaceAll(/^-|-$/g, "")
      .toLowerCase()
  );
};
