import {
  array,
  assert,
  integer,
  property,
  string as stringArbitrary,
  uint8Array,
} from "fast-check";

import { encodeBase58 } from "@/Crypto/encodeBase58";

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

describe("encodeBase58 properties", () => {
  it("writes the bytes as one big-endian base 58 number", async () => {
    await assert(
      property(uint8Array(), (bytes) => {
        let value = 0n;
        for (const character of encodeBase58(bytes)) {
          expect(ALPHABET).toContain(character);
          value = value * 58n + BigInt(ALPHABET.indexOf(character));
        }
        const hex = Array.from(bytes, (byte) =>
          byte.toString(16).padStart(2, "0"),
        ).join("");
        expect(value).toBe(BigInt(`0x0${hex}`));
      }),
    );
  });

  it("writes one leading 1 per leading zero byte", async () => {
    await assert(
      property(
        integer({ min: 0, max: 20 }),
        integer({ min: 1, max: 255 }),
        array(integer({ min: 0, max: 255 })),
        (zeros, first, rest) => {
          const payload = encodeBase58(new Uint8Array([first, ...rest]));
          expect(payload.startsWith("1")).toBe(false);
          expect(
            encodeBase58(
              new Uint8Array([
                ...Array.from({ length: zeros }, () => 0),
                first,
                ...rest,
              ]),
            ),
          ).toBe("1".repeat(zeros) + payload);
        },
      ),
    );
  });

  it("encodes a string as its UTF-8 bytes", async () => {
    await assert(
      property(stringArbitrary({ unit: "binary" }), (text) => {
        expect(encodeBase58(text)).toBe(
          encodeBase58(new TextEncoder().encode(text)),
        );
      }),
    );
  });
});
