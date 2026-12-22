import { assert, constantFrom, property, string } from "fast-check";

import { trim } from "@/Pipe/trim";
import { pipe } from "@/Tool/pipe";

const whitespace = [
  " ",
  "\t",
  "\n",
  "\r",
  "\v",
  "\f",
  "\u00A0",
  "\u1680",
  "\u2003",
  "\u2028",
  "\u2029",
  "\u202F",
  "\u205F",
  "\u3000",
  "\uFEFF",
];
const padding = string({ unit: constantFrom(...whitespace) });
const character = string({
  unit: "grapheme",
  minLength: 1,
  maxLength: 1,
}).filter((value) => /^\S+$/u.test(value));

describe("trim properties", () => {
  it("removes all whitespace around the text and none inside it", async () => {
    await assert(
      property(
        padding,
        character,
        padding,
        character,
        padding,
        (left, first, middle, last, right) => {
          expect(pipe(left + first + middle + last + right, trim())).toBe(
            first + middle + last,
          );
        },
      ),
    );
  });

  it("returns an empty string for whitespace only", async () => {
    await assert(
      property(padding, (value) => {
        expect(pipe(value, trim())).toBe("");
      }),
    );
  });

  it("is idempotent and returns a part of the input", async () => {
    await assert(
      property(string({ unit: "binary" }), (value) => {
        const trimmed = pipe(value, trim());
        expect(pipe(trimmed, trim())).toBe(trimmed);
        expect(value).toContain(trimmed);
      }),
    );
  });
});
