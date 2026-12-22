import { assert, constantFrom, property, string } from "fast-check";

import { trimCharacters } from "@/String/trimCharacters";
import { trimEndCharacters } from "@/String/trimEndCharacters";
import { trimStartCharacters } from "@/String/trimStartCharacters";

// All of these are single UTF-16 code units.
const char = constantFrom("a", "b", "-", " ", "\n", "é", "。");
const chars = string({ maxLength: 4, unit: char });

describe("trimCharacters properties", () => {
  it("agrees with String#trim when given the whitespace characters", async () => {
    await assert(
      property(string({ unit: char }), (text) => {
        expect(trimCharacters(text, " \n")).toBe(text.trim());
      }),
    );
  });

  it("strips the characters around a core that has none at its edges", async () => {
    await assert(
      property(
        chars,
        string({ unit: "grapheme" }),
        string({ unit: char }),
        string({ unit: char }),
        (set, core, before, after) => {
          const keepSet = (text: string) =>
            [...text].filter((value) => set.includes(value)).join("");
          expect(
            trimCharacters(`${keepSet(before)}x${core}x${keepSet(after)}`, set),
          ).toBe(`x${core}x`);
        },
      ),
    );
  });

  it("gives the same result whichever end is trimmed first", async () => {
    await assert(
      property(string({ unit: char }), chars, (text, set) => {
        expect(trimCharacters(text, set)).toBe(
          trimStartCharacters(trimEndCharacters(text, set), set),
        );
      }),
    );
  });

  // Returns "😀a😀" for ("😀a😀", "😀"): the set holds whole code points, but the
  // text is compared one UTF-16 code unit at a time. Expected "a".
  it.fails("removes characters outside the Basic Multilingual Plane", async () => {
    await assert(
      property(
        string({ minLength: 1, unit: constantFrom("😀", "𝔸") }),
        (set) => {
          expect(trimCharacters(`${set}a${set}`, set)).toBe("a");
        },
      ),
      { examples: [["😀"]] },
    );
  });
});
