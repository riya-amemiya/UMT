import {
  array,
  assert,
  property,
  string,
  stringMatching,
  tuple,
} from "fast-check";

import { constantCase } from "@/String/constantCase";
import { words } from "@/String/words";

const lowercaseWord = stringMatching(/^[a-z][\da-z]{0,6}$/);
const separator = string({
  minLength: 1,
  unit: string({ maxLength: 1, minLength: 1, unit: "binary" }).filter(
    (char) => !/[\p{L}\p{M}\p{N}]/u.test(char),
  ),
});

describe("constantCase properties", () => {
  it("joins words split by any separators with single underscores", async () => {
    await assert(
      property(
        array(tuple(separator, lowercaseWord), { minLength: 1 }),
        separator,
        (pairs, tail) => {
          expect(
            constantCase(pairs.map((pair) => pair.join("")).join("") + tail),
          ).toBe(pairs.map(([, word]) => word.toUpperCase()).join("_"));
        },
      ),
    );
  });

  it("splits camel case humps", async () => {
    await assert(
      property(
        array(stringMatching(/^[A-Z][a-z]{1,5}$/), { minLength: 1 }),
        (humps) => {
          expect(constantCase(humps.join(""))).toBe(
            humps.join("_").toUpperCase(),
          );
        },
      ),
    );
  });

  it("emits one underscore between consecutive words of any text", async () => {
    await assert(
      property(string({ minLength: 1, unit: "grapheme" }), (text) => {
        expect(constantCase(text).split("_").filter(Boolean)).toHaveLength(
          words(text).length,
        );
        expect(constantCase(text)).not.toMatch(/^_|__|_$/);
      }),
    );
  });

  it("keeps every letter and number with its marks in order, ignoring case", async () => {
    const fold = (text: string) =>
      text.toLowerCase().toUpperCase().normalize("NFD");
    await assert(
      property(string({ unit: "binary" }), (text) => {
        expect(fold(constantCase(text).replaceAll("_", ""))).toBe(
          fold((text.match(/[\p{L}\p{N}]\p{M}*/gu) ?? []).join("")),
        );
      }),
    );
  });

  // A digit followed by an uppercase letter is a word boundary, so digits are
  // left out: "a1b" gives "A1B", which reads as the words "A1" and "B".
  it("is idempotent on words made of letters only", async () => {
    await assert(
      property(string({ unit: stringMatching(/^[ A-Za-z_-]$/) }), (text) => {
        expect(constantCase(constantCase(text))).toBe(constantCase(text));
      }),
    );
  });
});
