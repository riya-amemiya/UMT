import {
  array,
  assert,
  property,
  string,
  stringMatching,
  tuple,
} from "fast-check";

import { pascalCase } from "@/String/pascalCase";
import { titleCase } from "@/String/titleCase";

const lowercaseWord = stringMatching(/^[a-z][\da-z]{0,6}$/);
const separator = string({
  minLength: 1,
  unit: string({ maxLength: 1, minLength: 1, unit: "binary" }).filter(
    (char) => !/[\p{L}\p{M}\p{N}]/u.test(char),
  ),
});

describe("pascalCase properties", () => {
  it("capitalizes and joins words split by any separators", async () => {
    await assert(
      property(
        array(tuple(separator, lowercaseWord)),
        separator,
        (pairs, tail) => {
          expect(
            pascalCase(pairs.map((pair) => pair.join("")).join("") + tail),
          ).toBe(
            pairs
              .map(([, word]) => word[0].toUpperCase() + word.slice(1))
              .join(""),
          );
        },
      ),
    );
  });

  // A one-letter word followed by another word would read as an acronym.
  it("keeps names that are already in Pascal case", async () => {
    await assert(
      property(array(stringMatching(/^[A-Z][a-z]{1,5}\d?$/)), (humps) => {
        expect(pascalCase(humps.join(""))).toBe(humps.join(""));
      }),
    );
  });

  it("equals the title case without its spaces", async () => {
    await assert(
      property(string({ unit: "grapheme" }), (text) => {
        expect(pascalCase(text)).toBe(titleCase(text).replaceAll(" ", ""));
      }),
    );
  });

  it("keeps every letter and number with its marks in order, ignoring case", async () => {
    const fold = (text: string) =>
      text.toLowerCase().toUpperCase().normalize("NFD");
    await assert(
      property(string({ unit: "binary" }), (text) => {
        expect(fold(pascalCase(text))).toBe(
          fold((text.match(/[\p{L}\p{N}]\p{M}*/gu) ?? []).join("")),
        );
      }),
    );
  });
});
