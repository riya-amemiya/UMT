import {
  array,
  assert,
  property,
  string,
  stringMatching,
  tuple,
} from "fast-check";

import { capitalize } from "@/String/capitalize";
import { sentenceCase } from "@/String/sentenceCase";
import { snakeCase } from "@/String/snakeCase";

const lowercaseWord = stringMatching(/^[a-z][\da-z]{0,6}$/);
const separator = string({
  minLength: 1,
  unit: string({ maxLength: 1, minLength: 1, unit: "binary" }).filter(
    (char) => !/[\p{L}\p{M}\p{N}]/u.test(char),
  ),
});

describe("sentenceCase properties", () => {
  it("capitalizes only the first word and joins words with spaces", async () => {
    await assert(
      property(
        array(tuple(separator, lowercaseWord), { minLength: 1 }),
        separator,
        (pairs, tail) => {
          const sentence = pairs.map(([, word]) => word).join(" ");
          expect(
            sentenceCase(pairs.map((pair) => pair.join("")).join("") + tail),
          ).toBe(sentence[0].toUpperCase() + sentence.slice(1));
        },
      ),
    );
  });

  it("equals the capitalized snake case with spaces", async () => {
    await assert(
      property(string({ unit: "grapheme" }), (text) => {
        expect(sentenceCase(text)).toBe(
          capitalize(snakeCase(text).replaceAll("_", " ")),
        );
      }),
    );
  });

  it("is idempotent on ASCII text", async () => {
    await assert(
      property(string(), (text) => {
        expect(sentenceCase(sentenceCase(text))).toBe(sentenceCase(text));
      }),
    );
  });
});
