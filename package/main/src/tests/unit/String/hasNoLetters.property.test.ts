import {
  assert,
  constantFrom,
  oneof,
  property,
  string,
  stringMatching,
} from "fast-check";

import { hasNoLetters } from "@/String/hasNoLetters";

const text = string({ unit: "grapheme" });
const letterless = string({
  unit: oneof(
    stringMatching(/^[\d !#-]$/),
    constantFrom("🌟", "👩‍👩‍👧", "🇯🇵", "\n", "、", "٣", "\u0301"),
  ),
});
const letter = oneof(
  stringMatching(/^[A-Za-z]$/),
  constantFrom("é", "ß", "あ", "漢", "한", "ー", "Ω", "ک", "\u{10428}"),
);

describe("hasNoLetters properties", () => {
  it("holds for digits, symbols, emoji and combining marks", async () => {
    await assert(
      property(letterless, (value) => {
        expect(hasNoLetters(value)).toBe(true);
      }),
    );
  });

  it("fails as soon as one letter of any script is present", async () => {
    await assert(
      property(letterless, letter, letterless, (before, char, after) => {
        expect(hasNoLetters(before + char + after)).toBe(false);
      }),
    );
  });

  it("holds for a concatenation exactly when it holds for both parts", async () => {
    await assert(
      property(text, text, (left, right) => {
        expect(hasNoLetters(left + right)).toBe(
          hasNoLetters(left) && hasNoLetters(right),
        );
      }),
    );
  });
});
