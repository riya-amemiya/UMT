import {
  array,
  assert,
  constantFrom,
  property,
  string,
  tuple,
} from "fast-check";

import { normalizeWhitespace } from "@/String/normalizeWhitespace";

const whitespace = constantFrom(" ", "\t", "\n", "\r", "\u00A0", "\u3000");
const visibleWord = string({
  minLength: 1,
  unit: string({ maxLength: 1, minLength: 1, unit: "grapheme" }).filter(
    (char) => !/\s/.test(char),
  ),
});

describe("normalizeWhitespace properties", () => {
  it("joins words split by any whitespace with single spaces", async () => {
    await assert(
      property(
        array(tuple(string({ minLength: 1, unit: whitespace }), visibleWord)),
        string({ unit: whitespace }),
        (pairs, tail) => {
          expect(
            normalizeWhitespace(
              pairs.map((pair) => pair.join("")).join("") + tail,
            ),
          ).toBe(pairs.map(([, word]) => word).join(" "));
        },
      ),
    );
  });

  it("is idempotent", async () => {
    await assert(
      property(string({ unit: "binary" }), (text) => {
        expect(normalizeWhitespace(normalizeWhitespace(text))).toBe(
          normalizeWhitespace(text),
        );
      }),
    );
  });
});
