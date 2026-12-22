import {
  array,
  assert,
  mixedCase,
  property,
  string,
  stringMatching,
  tuple,
} from "fast-check";

import { titleCase } from "@/String/titleCase";
import { wordCount } from "@/String/wordCount";

const lowercaseWord = stringMatching(/^[a-z][\da-z]{0,6}$/);
const separator = string({
  minLength: 1,
  unit: string({ maxLength: 1, minLength: 1, unit: "binary" }).filter(
    (char) => !/[\p{L}\p{M}\p{N}]/u.test(char),
  ),
});

describe("titleCase properties", () => {
  it("capitalizes words split by any separators and joins them with spaces", async () => {
    await assert(
      property(
        array(tuple(separator, lowercaseWord)),
        separator,
        (pairs, tail) => {
          expect(
            titleCase(pairs.map((pair) => pair.join("")).join("") + tail),
          ).toBe(
            pairs
              .map(([, word]) => word[0].toUpperCase() + word.slice(1))
              .join(" "),
          );
        },
      ),
    );
  });

  it("starts every ASCII word uppercase and continues it lowercase", async () => {
    await assert(
      property(mixedCase(string()), (text) => {
        expect(titleCase(text)).toMatch(
          /^(?:[\dA-Z][\da-z]*(?: [\dA-Z][\da-z]*)*)?$/,
        );
      }),
    );
  });

  it("keeps the number of words", async () => {
    await assert(
      property(string({ unit: "grapheme" }), (text) => {
        expect(titleCase(text).split(" ").filter(Boolean)).toHaveLength(
          wordCount(text),
        );
      }),
    );
  });

  it("is idempotent on ASCII text", async () => {
    await assert(
      property(string(), (text) => {
        expect(titleCase(titleCase(text))).toBe(titleCase(text));
      }),
    );
  });
});
