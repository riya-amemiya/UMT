import {
  array,
  assert,
  property,
  string,
  stringMatching,
  tuple,
} from "fast-check";

import { snakeCase } from "@/String/snakeCase";
import { words } from "@/String/words";

const lowercaseWord = stringMatching(/^[a-z][\da-z]{0,6}$/);
const separator = string({
  minLength: 1,
  unit: string({ maxLength: 1, minLength: 1, unit: "binary" }).filter(
    (char) => !/[\p{L}\p{M}\p{N}]/u.test(char),
  ),
});

describe("snakeCase properties", () => {
  it("joins words split by any separators with single underscores", async () => {
    await assert(
      property(
        array(tuple(separator, lowercaseWord), { minLength: 1 }),
        separator,
        (pairs, tail) => {
          expect(
            snakeCase(pairs.map((pair) => pair.join("")).join("") + tail),
          ).toBe(pairs.map(([, word]) => word).join("_"));
        },
      ),
    );
  });

  it("splits camel case humps", async () => {
    await assert(
      property(
        array(stringMatching(/^[A-Z][a-z]{1,5}$/), { minLength: 1 }),
        (humps) => {
          expect(snakeCase(humps.join(""))).toBe(humps.join("_").toLowerCase());
        },
      ),
    );
  });

  it("emits one underscore between consecutive words of any text", async () => {
    await assert(
      property(string({ minLength: 1, unit: "grapheme" }), (text) => {
        expect(snakeCase(text).split("_").filter(Boolean)).toHaveLength(
          words(text).length,
        );
        expect(snakeCase(text)).not.toMatch(/^_|__|_$/);
      }),
    );
  });

  it("keeps every letter and number with its marks in order, ignoring case", async () => {
    const fold = (text: string) =>
      text.toLowerCase().toUpperCase().normalize("NFD");
    await assert(
      property(string({ unit: "binary" }), (text) => {
        expect(fold(snakeCase(text).replaceAll("_", ""))).toBe(
          fold((text.match(/[\p{L}\p{N}]\p{M}*/gu) ?? []).join("")),
        );
      }),
    );
  });

  it("is idempotent on ASCII text", async () => {
    await assert(
      property(string(), (text) => {
        expect(snakeCase(snakeCase(text))).toBe(snakeCase(text));
      }),
    );
  });
});
