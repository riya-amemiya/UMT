import { assert, constantFrom, property, string } from "fast-check";

import { trimEndCharacters } from "@/String/trimEndCharacters";

// All of these are single UTF-16 code units.
const char = constantFrom("a", "b", "-", " ", "\n", "é", "。");
const chars = string({ maxLength: 4, unit: char });

describe("trimEndCharacters properties", () => {
  it("removes the longest trailing run of the given characters", async () => {
    await assert(
      property(string({ unit: char }), chars, (text, set) => {
        const trimmed = trimEndCharacters(text, set);
        expect(text.startsWith(trimmed)).toBe(true);
        expect(
          [...text.slice(trimmed.length)].every((removed) =>
            set.includes(removed),
          ),
        ).toBe(true);
        expect(trimmed === "" || !set.includes(trimmed.slice(-1))).toBe(true);
      }),
    );
  });

  it("keeps text that does not end with one of the characters", async () => {
    await assert(
      property(string({ unit: "grapheme" }), chars, (text, set) => {
        expect(trimEndCharacters(`${text}x`, set)).toBe(`${text}x`);
      }),
    );
  });

  it("is idempotent and ignores the order and repetition of the characters", async () => {
    await assert(
      property(string({ unit: char }), chars, (text, set) => {
        const trimmed = trimEndCharacters(text, set);
        expect(trimEndCharacters(trimmed, set)).toBe(trimmed);
        expect(
          trimEndCharacters(text, [...set, ...set].reverse().join("")),
        ).toBe(trimmed);
      }),
    );
  });

  // Returns "a😀" for ("a😀", "😀"): the set holds whole code points, but
  // the text is compared one UTF-16 code unit at a time. Expected "a".
  it.fails("removes characters outside the Basic Multilingual Plane", async () => {
    await assert(
      property(
        string({ minLength: 1, unit: constantFrom("😀", "𝔸") }),
        (set) => {
          expect(trimEndCharacters(`a${set}`, set)).toBe("a");
        },
      ),
      { examples: [["😀"]] },
    );
  });
});
