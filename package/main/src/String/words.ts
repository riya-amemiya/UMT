/**
Splits a string into words on case boundaries and non-alphanumeric separators.
Uses Unicode property escapes so CJK and other letters are preserved.
Combining marks belong to the letter or number before them, so composed and
decomposed text (NFC and NFD) is split alike.

@param {string} string_ - Input string
@param {RegExp} [pattern] - Custom matching pattern; defaults to a Unicode word matcher
@returns {string[]} Array of words
@example
words("helloWorld foo-bar"); // ["hello", "World", "foo", "bar"]
words("XMLHttpRequest"); // ["XML", "Http", "Request"]
words("cafe\u0301Bar"); // ["cafe\u0301", "Bar"]
*/
export const words = (string_: string, pattern?: RegExp): string[] => {
  if (pattern) {
    return string_.match(pattern) ?? [];
  }
  const withBoundaries = string_
    .replaceAll(/([\p{Ll}\p{N}]\p{M}*)(\p{Lu})/gu, "$1 $2")
    .replaceAll(/(\p{Lu}\p{M}*)(\p{Lu}\p{M}*\p{Ll})/gu, "$1 $2");
  return withBoundaries.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu) ?? [];
};
