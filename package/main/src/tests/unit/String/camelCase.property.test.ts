import {
  array,
  assert,
  property,
  string,
  stringMatching,
  tuple,
} from "fast-check";

import { camelCase } from "@/String/camelCase";

const word = stringMatching(/^[a-z][\da-z]{0,6}$/);
const separator = string({
  minLength: 1,
  unit: string({ maxLength: 1, minLength: 1, unit: "binary" }).filter(
    (char) => !/[\dA-Za-z]/.test(char.toUpperCase()),
  ),
});
// Characters such as "ß", "ı" or "ŉ" are left out: they are separators, but
// their uppercase form holds ASCII letters, which can surface in the output.
const text = string({
  unit: string({ maxLength: 1, minLength: 1, unit: "binary" }).filter(
    (char) => /[\dA-Za-z]/.test(char) === /[\dA-Za-z]/.test(char.toUpperCase()),
  ),
});

describe("camelCase properties", () => {
  it("joins separated words, capitalizing all but the first", async () => {
    await assert(
      property(
        word,
        array(tuple(separator, word)),
        separator,
        (first, rest, edge) => {
          const input = first + rest.map((pair) => pair.join("")).join("");
          const expected =
            first +
            rest
              .map(([, next]) => next[0].toUpperCase() + next.slice(1))
              .join("");
          expect(camelCase(input)).toBe(expected);
          expect(camelCase(edge + input + edge)).toBe(expected);
        },
      ),
    );
  });

  it("returns only ASCII alphanumerics without a leading uppercase letter", async () => {
    await assert(
      property(text, (input) => {
        expect(camelCase(input)).toMatch(/^(?:[\da-z][\dA-Za-z]*)?$/);
      }),
    );
  });

  it("keeps every ASCII alphanumeric in order, ignoring case", async () => {
    await assert(
      property(text, (input) => {
        expect(camelCase(input).toLowerCase()).toBe(
          input.replaceAll(/[^\dA-Za-z]/g, "").toLowerCase(),
        );
      }),
    );
  });

  it("is idempotent", async () => {
    await assert(
      property(text, (input) => {
        expect(camelCase(camelCase(input))).toBe(camelCase(input));
      }),
    );
  });
});
