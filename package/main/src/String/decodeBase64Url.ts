import { fromBase64 } from "./fromBase64";

/**
Converts URL-safe Base64 (RFC 4648 section 5) to string.
ASCII whitespace is ignored, as in fromBase64.
@param {string} base64UrlString - URL-safe Base64 encoded string, with or without "=" padding
@returns Decoded string from URL-safe Base64
@example decodeBase64Url("SGVsbG8gV29ybGQ"); // "Hello World"
@example decodeBase64Url("SGVsbG8gV29ybGQ="); // "Hello World"
*/
export const decodeBase64Url = (base64UrlString: string): string => {
  const base64 = base64UrlString
    .replaceAll(/[\t\n\f\r ]/g, "")
    .replaceAll("-", "+")
    .replaceAll("_", "/");
  return fromBase64(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
};
