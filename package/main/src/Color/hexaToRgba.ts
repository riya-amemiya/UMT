/**
Convert hexadecimal color code to RGBA color values
@param hex Hexadecimal color code (3, 6, or 8 digits with #), not validated
@returns {Object} RGBA values (r, g, b as 0-255, a as 0-1), NaN for malformed digits
@example hexaToRgba("#00000000") // { r: 0, g: 0, b: 0, a: 0 }
*/
export const hexaToRgba = (
  hex: string,
): {
  r: number;
  g: number;
  b: number;
  a: number;
} => {
  let hexCode = hex.replace("#", "");

  // Convert 3-digit hex to 6-digit format
  if (hexCode.length === 3) {
    hexCode = [...hexCode].map((char) => char + char).join("");
  }

  const r = Number.parseInt(hexCode.slice(0, 2), 16);
  const g = Number.parseInt(hexCode.slice(2, 4), 16);
  const b = Number.parseInt(hexCode.slice(4, 6), 16);
  const alphaValue =
    hexCode.length === 8 ? Number.parseInt(hexCode.slice(6, 8), 16) : 255;
  const a = Math.round((alphaValue / 255) * 100) / 100;

  // NaN check is not necessary since validation is the responsibility of the caller
  return { r, g, b, a };
};
