import {
  array,
  assert,
  constantFrom,
  oneof,
  property,
  string as stringArbitrary,
  uint8Array,
} from "fast-check";

import { decodeBase32 } from "@/Crypto/decodeBase32";
import { encodeBase32 } from "@/Crypto/encodeBase32";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

describe("decodeBase32 properties", () => {
  it("restores any bytes encoded by encodeBase32", async () => {
    await assert(
      property(uint8Array(), (bytes) => {
        expect([...decodeBase32(encodeBase32(bytes))]).toEqual([...bytes]);
      }),
    );
  });

  it("does not depend on the padding", async () => {
    await assert(
      property(uint8Array(), (bytes) => {
        expect([
          ...decodeBase32(encodeBase32(bytes).replaceAll("=", "")),
        ]).toEqual([...bytes]);
      }),
    );
  });

  it("concatenates the 5-bit groups and drops the incomplete last byte", async () => {
    await assert(
      property(array(constantFrom(...ALPHABET)), (letters) => {
        const bits = letters
          .map((letter) =>
            ALPHABET.indexOf(letter).toString(2).padStart(5, "0"),
          )
          .join("");
        expect([...decodeBase32(letters.join(""))]).toEqual(
          (bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2)),
        );
      }),
    );
  });

  it("skips every equals sign and reads other foreign characters as zero", async () => {
    await assert(
      property(
        array(
          oneof(
            constantFrom(...ALPHABET, "="),
            stringArbitrary({ unit: "binary", minLength: 1, maxLength: 1 }),
          ),
        ),
        (characters) => {
          expect([...decodeBase32(characters.join(""))]).toEqual([
            ...decodeBase32(
              characters
                .filter((character) => character !== "=")
                .map((character) =>
                  ALPHABET.includes(character) ? character : "A",
                )
                .join(""),
            ),
          ]);
        },
      ),
    );
  });
});
