import {
  assert,
  integer,
  mixedCase,
  property,
  string,
  stringMatching,
} from "fast-check";

import { capitalizeWord } from "@/String/capitalizeWord";

const asciiWord = stringMatching(/^[A-Za-z][\dA-Za-z]*$/);

describe("capitalizeWord properties", () => {
  // Only the first UTF-16 code unit is uppercased, so the first character is
  // drawn from the Basic Multilingual Plane.
  it("uppercases the first BMP character and lowercases the rest", async () => {
    await assert(
      property(
        integer({ max: 0xd7_ff, min: 0 }),
        string({ unit: "grapheme" }),
        (code, rest) => {
          const first = String.fromCodePoint(code);
          expect(capitalizeWord(first + rest)).toBe(
            first.toUpperCase() + rest.toLowerCase(),
          );
        },
      ),
    );
  });

  it("does not depend on the case of an ASCII word", async () => {
    await assert(
      property(mixedCase(asciiWord), (word) => {
        expect(capitalizeWord(word)).toBe(capitalizeWord(word.toLowerCase()));
        expect(capitalizeWord(word)).toBe(capitalizeWord(word.toUpperCase()));
      }),
    );
  });

  it("returns one uppercase letter followed by no uppercase letters", async () => {
    await assert(
      property(asciiWord, (word) => {
        expect(capitalizeWord(word)).toMatch(/^[A-Z][\da-z]*$/);
      }),
    );
  });

  it("is idempotent on ASCII text", async () => {
    await assert(
      property(string(), (text) => {
        expect(capitalizeWord(capitalizeWord(text))).toBe(capitalizeWord(text));
      }),
    );
  });
});
