import {
  assert,
  property,
  string as stringArbitrary,
  uint8Array,
} from "fast-check";

import { encodeHex } from "@/Crypto/encodeHex";

describe("encodeHex properties", () => {
  it("writes two lowercase digits per byte that parse back to the byte", async () => {
    await assert(
      property(uint8Array(), (bytes) => {
        const encoded = encodeHex(bytes);
        expect(encoded).toMatch(/^[\da-f]*$/);
        expect(encoded).toHaveLength(bytes.length * 2);
        expect(
          (encoded.match(/../g) ?? []).map((pair) => Number.parseInt(pair, 16)),
        ).toEqual([...bytes]);
      }),
    );
  });

  it("turns concatenation of bytes into concatenation of strings", async () => {
    await assert(
      property(uint8Array(), uint8Array(), (left, right) => {
        expect(encodeHex(new Uint8Array([...left, ...right]))).toBe(
          encodeHex(left) + encodeHex(right),
        );
      }),
    );
  });

  it("encodes a string as its UTF-8 bytes", async () => {
    await assert(
      property(stringArbitrary({ unit: "binary" }), (text) => {
        expect(encodeHex(text)).toBe(encodeHex(new TextEncoder().encode(text)));
      }),
    );
  });
});
