import { assert, constantFrom, property, string } from "fast-check";

import { trimStartCharacters } from "@/String/trimStartCharacters";

// All of these are single UTF-16 code units.
const char = constantFrom("a", "b", "-", " ", "\n", "é", "。");
const chars = string({ maxLength: 4, unit: char });

describe("trimStartCharacters properties", () => {
  it("removes the longest leading run of the given characters", async () => {
    await assert(
      property(string({ unit: char }), chars, (text, set) => {
        const trimmed = trimStartCharacters(text, set);
        expect(text.endsWith(trimmed)).toBe(true);
        expect(
          [...text.slice(0, text.length - trimmed.length)].every((removed) =>
            set.includes(removed),
          ),
        ).toBe(true);
        expect(trimmed === "" || !set.includes(trimmed.charAt(0))).toBe(true);
      }),
    );
  });

  it("keeps text that does not start with one of the characters", async () => {
    await assert(
      property(string({ unit: "grapheme" }), chars, (text, set) => {
        expect(trimStartCharacters(`x${text}`, set)).toBe(`x${text}`);
      }),
    );
  });

  it("is idempotent and ignores the order and repetition of the characters", async () => {
    await assert(
      property(string({ unit: char }), chars, (text, set) => {
        const trimmed = trimStartCharacters(text, set);
        expect(trimStartCharacters(trimmed, set)).toBe(trimmed);
        expect(
          trimStartCharacters(text, [...set, ...set].reverse().join("")),
        ).toBe(trimmed);
      }),
    );
  });

  // Returns "😀a" for ("😀a", "😀"): the set holds whole code points, but
  // the text is compared one UTF-16 code unit at a time. Expected "a".
  it.fails("removes characters outside the Basic Multilingual Plane", async () => {
    await assert(
      property(
        string({ minLength: 1, unit: constantFrom("😀", "𝔸") }),
        (set) => {
          expect(trimStartCharacters(`${set}a`, set)).toBe("a");
        },
      ),
      { examples: [["😀"]] },
    );
  });
});
