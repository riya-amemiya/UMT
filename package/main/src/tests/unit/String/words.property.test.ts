import {
  array,
  assert,
  constantFrom,
  property,
  string,
  stringMatching,
  tuple,
} from "fast-check";

import { words } from "@/String/words";

const separator = string({
  minLength: 1,
  unit: string({ maxLength: 1, minLength: 1, unit: "binary" }).filter(
    (char) => !/[\p{L}\p{M}\p{N}]/u.test(char),
  ),
});
const uncasedWord = string({
  minLength: 1,
  unit: constantFrom(
    "a",
    "é",
    "e\u0301",
    "日",
    "か\u3099",
    "ー",
    "한",
    "7",
    "\u{10428}",
  ),
});
const text = string({ unit: "grapheme" });

describe("words properties", () => {
  it("recovers words of any script from any separators", async () => {
    await assert(
      property(
        array(tuple(separator, uncasedWord)),
        separator,
        (pairs, tail) => {
          expect(
            words(pairs.map((pair) => pair.join("")).join("") + tail),
          ).toEqual(pairs.map(([, word]) => word));
        },
      ),
    );
  });

  it("splits camel case humps and an acronym before a hump", async () => {
    await assert(
      property(
        stringMatching(/^[A-Z]{0,4}$/),
        array(stringMatching(/^[A-Z][a-z]{1,5}\d{0,2}$/), { minLength: 1 }),
        (acronym, humps) => {
          expect(words(acronym + humps.join(""))).toEqual(
            [acronym, ...humps].filter(Boolean),
          );
        },
      ),
      { examples: [["XML", ["Http", "Request"]]] },
    );
  });

  it("keeps every letter and number with its marks in order and nothing else", async () => {
    await assert(
      property(string({ unit: "binary" }), (value) => {
        expect(words(value).join("")).toBe(
          (value.match(/[\p{L}\p{N}]\p{M}*/gu) ?? []).join(""),
        );
        expect(words(value)).not.toContain("");
      }),
    );
  });

  it("splits texts joined by a space independently", async () => {
    await assert(
      property(text, text, (left, right) => {
        expect(words(`${left} ${right}`)).toEqual([
          ...words(left),
          ...words(right),
        ]);
      }),
    );
  });

  it("splits composed and decomposed text alike", async () => {
    await assert(
      property(
        string({
          unit: constantFrom("a", "E", "é", "É", "が", "7", "-", " "),
        }),
        (value) => {
          expect(words(value.normalize("NFD"))).toEqual(
            words(value).map((word) => word.normalize("NFD")),
          );
        },
      ),
    );
  });

  it("returns every match of a custom pattern", async () => {
    await assert(
      property(
        string({ unit: constantFrom("a", "B", "1", " ", "-") }),
        constantFrom(/[a-z]+/g, /\d/g, /[A-Z]\d?/g, /[^ ]+/g),
        (value, pattern) => {
          expect(words(value, pattern)).toEqual(
            Array.from(value.matchAll(pattern), ([match]) => match),
          );
        },
      ),
    );
  });
});
