import { BASE32_ALPHABET } from "./constants";

const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder();
const BASE32_ALPHABET_CODES = TEXT_ENCODER.encode(BASE32_ALPHABET);
const BASE32_PADDING_CHAR_CODE = "=".codePointAt(0)!;

/**
Encodes a string or Uint8Array to Base32 format
@param {string | Uint8Array} input - The input to encode
@returns {string} Base32 encoded string
@example encodeBase32("Hello"); // "JBSWY3DP"
*/
export const encodeBase32 = (input: string | Uint8Array): string => {
  const bytes = typeof input === "string" ? TEXT_ENCODER.encode(input) : input;

  // Stryker disable next-line ConditionalExpression,BlockStatement: only a fast path
  if (bytes.length === 0) {
    return "";
  }

  const charCount = Math.ceil((bytes.length * 8) / 5);
  const paddingLength = (8 - (charCount % 8)) % 8;
  const output = new Uint8Array(charCount + paddingLength);
  let offset = 0;
  let buffer = 0;
  let bufferLength = 0;

  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bufferLength += 8;

    // Stryker disable next-line EqualityOperator: 5 remaining bits are written later
    while (bufferLength >= 5) {
      bufferLength -= 5;
      output[offset++] = BASE32_ALPHABET_CODES[(buffer >> bufferLength) & 0x1f];
    }
  }

  // Stryker disable next-line ConditionalExpression,EqualityOperator: without remaining bits the write is out of bounds and ignored
  if (bufferLength > 0) {
    output[offset++] =
      BASE32_ALPHABET_CODES[(buffer << (5 - bufferLength)) & 0x1f];
  }

  output.fill(BASE32_PADDING_CHAR_CODE, offset);
  return TEXT_DECODER.decode(output);
};
