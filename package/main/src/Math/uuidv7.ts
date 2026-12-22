const HEX_BYTES = Array.from({ length: 256 }, (_, byte) =>
  byte.toString(16).padStart(2, "0"),
);

/**
Generates a UUID v7 (Universally Unique Identifier version 7)
@returns {string} A UUID v7 string in the format xxxxxxxx-xxxx-7xxx-8xxx-xxxxxxxxxxxx
@example
const id = uuidv7(); // e.g. "018d6e78-e1e5-7c3c-8bf9-ae5942f2ba1c"
@description
UUID v7 is time-ordered and contains:
- 48 bits of Unix timestamp in milliseconds
- 74 bits of random data
- 4 bits of version (7)
- 2 bits of variant (2)
This implementation follows the UUID v7 draft specification.
*/
export const uuidv7 = (): string => {
  const unixTsMs = Date.now();

  // Create a single 16-byte buffer for the UUID
  const bytes = new Uint8Array(16);

  // Fill the entire buffer with random data first.
  // This avoids allocating a separate 10-byte buffer for randomness.
  // We will overwrite the first 6 bytes with the timestamp.
  globalThis.crypto.getRandomValues(bytes);

  // Overwrite first 6 bytes with 48-bit timestamp (Big-Endian)
  // Note: We use division because JS bitwise operators truncate to 32 bits,
  // which would corrupt the 48-bit timestamp. Storing into the buffer keeps
  // the lowest 8 bits of the integer part.
  bytes[0] = unixTsMs / 0x1_00_00_00_00_00;
  bytes[1] = unixTsMs / 0x1_00_00_00_00;
  bytes[2] = unixTsMs / 0x1_00_00_00;
  bytes[3] = unixTsMs / 0x1_00_00;
  bytes[4] = unixTsMs / 0x1_00;
  bytes[5] = unixTsMs;

  // Version 7 (0x70) + 4 bits from random data (already in bytes[6])
  bytes[6] = 0x70 | (bytes[6] & 0x0f);

  // Variant 2 (0x80) + 6 bits from random data (already in bytes[8])
  bytes[8] = 0x80 | (bytes[8] & 0x3f);

  // Convert to string (unrolled for performance)
  // Format: 8-4-4-4-12 hex digits (xxxxxxxx-xxxx-7xxx-8xxx-xxxxxxxxxxxx)
  return (
    HEX_BYTES[bytes[0]] +
    HEX_BYTES[bytes[1]] +
    HEX_BYTES[bytes[2]] +
    HEX_BYTES[bytes[3]] +
    "-" +
    HEX_BYTES[bytes[4]] +
    HEX_BYTES[bytes[5]] +
    "-" +
    HEX_BYTES[bytes[6]] +
    HEX_BYTES[bytes[7]] +
    "-" +
    HEX_BYTES[bytes[8]] +
    HEX_BYTES[bytes[9]] +
    "-" +
    HEX_BYTES[bytes[10]] +
    HEX_BYTES[bytes[11]] +
    HEX_BYTES[bytes[12]] +
    HEX_BYTES[bytes[13]] +
    HEX_BYTES[bytes[14]] +
    HEX_BYTES[bytes[15]]
  );
};
