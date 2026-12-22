const TEXT_ENCODER = new TextEncoder();
const HEX_LOWER = TEXT_ENCODER.encode("0123456789abcdef");
const HEX_UPPER = TEXT_ENCODER.encode("ABCDEF");
const HEX_DECODE_TABLE = new Uint8Array(256);

for (const [value, code] of HEX_LOWER.entries()) {
  HEX_DECODE_TABLE[code] = value;
}
for (const [index, code] of HEX_UPPER.entries()) {
  HEX_DECODE_TABLE[code] = index + 10;
}

/**
Decodes a hexadecimal string to Uint8Array
@param {string} input - Hexadecimal string (lowercase or uppercase, two characters per byte)
@returns {Uint8Array} Decoded bytes
@example decodeHex("48656c6c6f"); // Uint8Array for "Hello"
*/
export const decodeHex = (input: string): Uint8Array => {
  const byteLength = input.length >> 1;
  const output = new Uint8Array(byteLength);

  // Stryker disable next-line EqualityOperator: a write past the end is ignored
  for (let index = 0; index < byteLength; index++) {
    const high = Number(input.codePointAt(index * 2));
    const low = Number(input.codePointAt(index * 2 + 1));
    output[index] =
      ((HEX_DECODE_TABLE[high] ?? 0) << 4) | (HEX_DECODE_TABLE[low] ?? 0);
  }

  return output;
};
