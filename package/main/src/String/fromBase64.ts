const TEXT_DECODER = new TextDecoder(undefined, { ignoreBOM: true });

/**
Converts Base64 to string
@param {string} base64String - Base64 encoded string
@returns Decoded string from Base64
*/
export const fromBase64 = (base64String: string): string => {
  if (base64String.length === 0) {
    return "";
  }

  const binary = atob(base64String);
  const bytes = new Uint8Array(binary.length);
  // Stryker disable next-line EqualityOperator: a write past the end of a typed array is ignored
  for (let index = 0; index < binary.length; index++) {
    // eslint-disable-next-line unicorn/prefer-code-point
    bytes[index] = binary.charCodeAt(index);
  }
  return TEXT_DECODER.decode(bytes);
};
