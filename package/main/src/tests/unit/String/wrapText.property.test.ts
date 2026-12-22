import {
  array,
  assert,
  constantFrom,
  integer,
  oneof,
  property,
  string,
} from "fast-check";

import { wrapText } from "@/String/wrapText";

const word = string({
  maxLength: 8,
  minLength: 1,
  unit: constantFrom("a", "b", "-", "日", "😀", "\u00A0"),
});
const space = constantFrom(" ", "\t", "\r", "\f", "\v", "  ");
const text = array(
  oneof(
    { arbitrary: word, weight: 4 },
    { arbitrary: space, weight: 4 },
    { arbitrary: constantFrom("\n"), weight: 1 },
  ),
  { maxLength: 40 },
).map((parts) => parts.join(""));
const width = integer({ max: 20, min: 0 });

describe("wrapText properties", () => {
  it("keeps every word in order and separates words with one space or break", async () => {
    await assert(
      property(text, width, (value, limit) => {
        expect(wrapText(value, limit).split(/[ \n]/).filter(Boolean)).toEqual(
          value.split(/[\t\n\v\f\r ]+/).filter(Boolean),
        );
        expect(wrapText(value, limit)).not.toMatch(/[\t\v\f\r]| {2}|^ | $/m);
      }),
    );
  });

  it("exceeds the width only for a single long word", async () => {
    await assert(
      property(text, width, (value, limit) => {
        for (const line of wrapText(value, limit).split("\n")) {
          expect(line.length <= limit || !line.includes(" ")).toBe(true);
        }
      }),
    );
  });

  it("breaks a line only when the next word does not fit", async () => {
    await assert(
      property(array(word, { minLength: 1 }), width, (tokens, limit) => {
        const lines = wrapText(tokens.join(" "), limit).split("\n");
        for (const [index, line] of lines.slice(0, -1).entries()) {
          const [next] = lines[index + 1].split(" ");
          expect(`${line} ${next}`.length).toBeGreaterThan(limit);
        }
      }),
    );
  });

  it("wraps each existing line on its own", async () => {
    await assert(
      property(text, text, width, (first, second, limit) => {
        expect(wrapText(`${first}\n${second}`, limit)).toBe(
          `${wrapText(first, limit)}\n${wrapText(second, limit)}`,
        );
      }),
    );
  });

  it("is idempotent", async () => {
    await assert(
      property(text, width, (value, limit) => {
        expect(wrapText(wrapText(value, limit), limit)).toBe(
          wrapText(value, limit),
        );
      }),
    );
  });
});
