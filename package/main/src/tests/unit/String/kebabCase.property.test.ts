import {
  array,
  assert,
  property,
  string,
  stringMatching,
  tuple,
} from "fast-check";

import { kebabCase } from "@/String/kebabCase";
import { snakeCase } from "@/String/snakeCase";

const lowercaseWord = stringMatching(/^[a-z][\da-z]{0,6}$/);
const separator = string({
  minLength: 1,
  unit: string({ maxLength: 1, minLength: 1, unit: "binary" }).filter(
    (char) => !/[\dA-Za-z]/.test(char),
  ),
});

describe("kebabCase properties", () => {
  it("joins words split by any separators with single dashes", async () => {
    await assert(
      property(
        array(tuple(separator, lowercaseWord)),
        separator,
        (pairs, tail) => {
          expect(
            kebabCase(pairs.map((pair) => pair.join("")).join("") + tail),
          ).toBe(pairs.map(([, word]) => word).join("-"));
        },
      ),
    );
  });

  it("splits camel case humps and an acronym before a hump", async () => {
    await assert(
      property(
        stringMatching(/^[A-Z]{0,4}$/),
        array(stringMatching(/^[A-Z][a-z]{1,5}$/), { minLength: 1 }),
        (acronym, humps) => {
          expect(kebabCase(acronym + humps.join(""))).toBe(
            [acronym, ...humps].filter(Boolean).join("-").toLowerCase(),
          );
        },
      ),
      { examples: [["XML", ["Http", "Request"]]] },
    );
  });

  it("returns a dash-separated lowercase ASCII identifier and is idempotent", async () => {
    await assert(
      property(string({ unit: "grapheme" }), (text) => {
        expect(kebabCase(text)).toMatch(/^(?:[\da-z]+(?:-[\da-z]+)*)?$/);
        expect(kebabCase(kebabCase(text))).toBe(kebabCase(text));
      }),
    );
  });

  // Digits are left out: snakeCase starts a new word at an uppercase letter
  // after a digit, kebabCase does not.
  it("agrees with snakeCase on ASCII text without digits", async () => {
    await assert(
      property(
        string().map((text) => text.replaceAll(/\d/g, "")),
        (text) => {
          expect(kebabCase(text)).toBe(snakeCase(text).replaceAll("_", "-"));
        },
      ),
    );
  });
});
