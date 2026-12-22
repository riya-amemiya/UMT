import {
  assert,
  property,
  string as stringArbitrary,
  uint8Array,
} from "fast-check";

import { encodeBase32 } from "@/Crypto/encodeBase32";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

describe("encodeBase32 properties", () => {
  it("maps every 5-bit group of the input to its RFC 4648 letter", async () => {
    await assert(
      property(uint8Array(), (bytes) => {
        const bits = Array.from(bytes, (byte) =>
          byte.toString(2).padStart(8, "0"),
        ).join("");
        const letters = (bits.match(/.{1,5}/g) ?? []).map(
          (group) => ALPHABET[Number.parseInt(group.padEnd(5, "0"), 2)],
        );
        expect(encodeBase32(bytes).replace(/=+$/, "")).toBe(letters.join(""));
      }),
    );
  });

  it("pads to a multiple of eight with the RFC 4648 padding length", async () => {
    await assert(
      property(uint8Array(), (bytes) => {
        const encoded = encodeBase32(bytes);
        expect(encoded.length % 8).toBe(0);
        expect(encoded).toMatch(/^[2-7A-Z]*=*$/);
        expect(encoded.length - encoded.replace(/=+$/, "").length).toBe(
          [0, 6, 4, 3, 1][bytes.length % 5],
        );
      }),
    );
  });

  it("encodes a string as its UTF-8 bytes", async () => {
    await assert(
      property(stringArbitrary({ unit: "binary" }), (text) => {
        expect(encodeBase32(text)).toBe(
          encodeBase32(new TextEncoder().encode(text)),
        );
      }),
    );
  });
});
