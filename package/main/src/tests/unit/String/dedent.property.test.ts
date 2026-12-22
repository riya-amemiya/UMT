import {
  array,
  assert,
  constantFrom,
  nat,
  property,
  string,
  tuple,
} from "fast-check";

import { dedent } from "@/String/dedent";
import { indent } from "@/String/indent";

const content = string({ minLength: 1, unit: "grapheme" }).filter(
  (line) => line.trimStart() === line,
);
const lines = array(tuple(nat(6), content), { minLength: 1 });
const anyText = array(
  string({ maxLength: 8, unit: constantFrom(" ", "\t", "a", "あ") }),
).map((parts) => parts.join("\n"));

describe("dedent properties", () => {
  it("removes the smallest indentation and keeps the relative one", async () => {
    await assert(
      property(lines, (entries) => {
        const smallest = Math.min(...entries.map(([depth]) => depth));
        expect(
          dedent(
            entries.map(([depth, line]) => " ".repeat(depth) + line).join("\n"),
          ),
        ).toBe(
          entries
            .map(([depth, line]) => " ".repeat(depth - smallest) + line)
            .join("\n"),
        );
      }),
    );
  });

  // Text made only of blank lines has no common indentation and is returned
  // unchanged, so at least one line has visible content here.
  it("cancels a uniform indent", async () => {
    await assert(
      property(
        anyText.filter((text) => text.trim() !== ""),
        nat(6),
        constantFrom(" ", "\t"),
        (text, count, char) => {
          expect(dedent(indent(text, count, char))).toBe(dedent(text));
        },
      ),
    );
  });

  it("returns text made only of blank lines unchanged", async () => {
    await assert(
      property(
        array(string({ unit: constantFrom(" ", "\t") })).map((parts) =>
          parts.join("\n"),
        ),
        (text) => {
          expect(dedent(text)).toBe(text);
        },
      ),
    );
  });

  it("is idempotent", async () => {
    await assert(
      property(anyText, (text) => {
        expect(dedent(dedent(text))).toBe(dedent(text));
      }),
    );
  });

  it("treats a tagged template like the interpolated string", async () => {
    await assert(
      property(anyText, nat(), (text, value) => {
        expect(dedent`
          ${text}
            ${value}
        `).toBe(
          dedent(`
          ${text}
            ${value}
        `),
        );
      }),
    );
  });
});
