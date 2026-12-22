import { BASE32_ALPHABET } from "./constants";

const BASE32_DECODE_TABLE = new Uint8Array(256);
const BASE32_ALPHABET_CODES = new TextEncoder().encode(BASE32_ALPHABET);
// "="
const BASE32_PADDING_CHAR_CODE = 0x3d;

for (const [value, code] of BASE32_ALPHABET_CODES.entries()) {
  BASE32_DECODE_TABLE[code] = value;
}

/**
Decodes a Base32 string to Uint8Array
@param {string} input - Base32 encoded string
@returns {Uint8Array} Decoded bytes
@example decodeBase32("JBSWY3DP"); // Uint8Array for "Hello"
*/
export const decodeBase32 = (input: string): Uint8Array => {
  // Write into a pre-sized Uint8Array instead of pushing boxed numbers and
  // copying at the end. Capacity is ceil(len/8)*5, the RFC 4648 maximum for
  // this input; unused padding capacity is trimmed with subarray.
  // Stryker disable next-line ArithmeticOperator: a larger capacity is trimmed
  const result = new Uint8Array(Math.ceil(input.length / 8) * 5);
  let offset = 0;
  let buffer = 0;
  let bufferLength = 0;

  for (let index = 0; index < input.length; index++) {
    const code = Number(input.codePointAt(index));
    if (code === BASE32_PADDING_CHAR_CODE) {
      continue;
    }
    if (code > 0xff_ff) {
      index++;
    }

    const value = BASE32_DECODE_TABLE[code] ?? 0;
    buffer = (buffer << 5) | value;
    bufferLength += 5;

    if (!(bufferLength >= 8)) {
      continue;
    }

    bufferLength -= 8;
    result[offset++] = (buffer >> bufferLength) & 0xff;
  }

  // Stryker disable next-line ConditionalExpression: only avoids a second view
  return offset === result.length ? result : result.subarray(0, offset);
};
