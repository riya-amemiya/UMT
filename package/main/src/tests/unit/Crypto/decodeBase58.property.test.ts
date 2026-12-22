import {
  array,
  assert,
  constantFrom,
  oneof,
  property,
  string as stringArbitrary,
  uint8Array,
} from "fast-check";

import { decodeBase58 } from "@/Crypto/decodeBase58";
import { encodeBase58 } from "@/Crypto/encodeBase58";

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

describe("decodeBase58 properties", () => {
  it("restores any bytes encoded by encodeBase58, leading zeros included", async () => {
    await assert(
      property(
        array(constantFrom(0), { maxLength: 5 }),
        uint8Array(),
        (zeros, bytes) => {
          const input = [...zeros, ...bytes];
          expect([
            ...decodeBase58(encodeBase58(new Uint8Array(input))),
          ]).toEqual(input);
        },
      ),
    );
  });

  it("is the right inverse of encodeBase58 on every base 58 string", async () => {
    await assert(
      property(
        stringArbitrary({ unit: constantFrom(...ALPHABET) }),
        (encoded) => {
          expect(encodeBase58(decodeBase58(encoded))).toBe(encoded);
        },
      ),
    );
  });

  it("matches schoolbook multiply-and-carry decoding", async () => {
    await assert(
      property(
        stringArbitrary({ unit: constantFrom(...ALPHABET) }),
        (encoded) => {
          const digits: number[] = [];
          for (const character of encoded) {
            let carry = ALPHABET.indexOf(character);
            for (let index = digits.length - 1; index >= 0; index--) {
              carry += digits[index] * 58;
              digits[index] = carry % 256;
              carry = Math.floor(carry / 256);
            }
            if (carry > 0) {
              digits.unshift(carry);
            }
          }
          const ones = encoded.length - encoded.replace(/^1+/, "").length;
          expect([...decodeBase58(encoded)]).toEqual([
            ...Array.from({ length: ones }, () => 0),
            ...digits,
          ]);
        },
      ),
    );
  });

  it("reads characters outside the alphabet as the digit zero", async () => {
    await assert(
      property(
        constantFrom(...ALPHABET.slice(1)),
        array(
          oneof(
            constantFrom(...ALPHABET, "0", "O", "I", "l"),
            stringArbitrary({ unit: "binary", minLength: 1, maxLength: 1 }),
          ),
        ),
        (first, rest) => {
          expect([...decodeBase58(first + rest.join(""))]).toEqual([
            ...decodeBase58(
              first +
                rest
                  .map((character) =>
                    ALPHABET.includes(character) ? character : "1",
                  )
                  .join(""),
            ),
          ]);
        },
      ),
    );
  });
});
