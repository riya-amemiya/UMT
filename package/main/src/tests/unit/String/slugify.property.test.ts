import {
  array,
  assert,
  constantFrom,
  property,
  string,
  stringMatching,
  tuple,
} from "fast-check";

import { slugify } from "@/String/slugify";

const accents = string({
  maxLength: 2,
  unit: constantFrom("\u0301", "\u0308", "\u0327", "\u030C"),
});
const separator = string({
  minLength: 1,
  unit: constantFrom(" ", "_", "-", "!", "/", "。", "こ", "😀"),
});

describe("slugify properties", () => {
  it("joins accented words of any case with single hyphens", async () => {
    await assert(
      property(
        array(
          tuple(
            separator,
            array(tuple(stringMatching(/^[\dA-Za-z]$/), accents), {
              minLength: 1,
            }),
          ),
        ),
        separator,
        (parts, tail) => {
          const title =
            parts
              .map(
                ([space, letters]) =>
                  space + letters.map((pair) => pair.join("")).join(""),
              )
              .join("") + tail;
          const slug = parts
            .map(([, letters]) =>
              letters.map(([letter]) => letter.toLowerCase()).join(""),
            )
            .join("-");
          expect(slugify(title)).toBe(slug);
          expect(slugify(title.normalize("NFC"))).toBe(slug);
        },
      ),
    );
  });

  it("returns only hyphen-separated lowercase ASCII words", async () => {
    await assert(
      property(string({ unit: "binary" }), (text) => {
        expect(slugify(text)).toMatch(/^(?:[\da-z]+(?:-[\da-z]+)*)?$/);
      }),
    );
  });

  it("is idempotent", async () => {
    await assert(
      property(string({ unit: "grapheme" }), (text) => {
        expect(slugify(slugify(text))).toBe(slugify(text));
      }),
    );
  });
});
