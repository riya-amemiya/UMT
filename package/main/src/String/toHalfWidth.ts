// From full-width "0" (U+FF10) to full-width "z" (U+FF5A)
const HALF_WIDTH_CHARS = Array.from({ length: 75 }, (_, index) => {
  const code = 0xff_10 + index;
  const isAlphanumeric =
    code <= 0xff_19 || (code >= 0xff_21 && code <= 0xff_3a) || code >= 0xff_41;
  return String.fromCodePoint(isAlphanumeric ? code - 0xfe_e0 : code);
});

/**
Convert full-width characters to half-width characters
@param {string} str - String to convert
@returns {string} - Converted string
*/
export const toHalfWidth = (string_: string): string => {
  let result = "";
  for (const character of string_) {
    // eslint-disable-next-line unicorn/prefer-code-point
    const code = character.charCodeAt(0);
    result +=
      code >= 0xff_10 && code <= 0xff_5a
        ? HALF_WIDTH_CHARS[code - 0xff_10]
        : character;
  }
  return result;
};
