import {
  array,
  assert,
  constantFrom,
  oneof,
  property,
  string as stringArbitrary,
} from "fast-check";

import { escapeRegExp } from "@/Tool/escapeRegExp";

const textArbitrary = (minLength = 0) =>
  oneof(
    stringArbitrary({ unit: "binary", minLength }),
    stringArbitrary({
      unit: constantFrom(..."$()*+.?[\\]^{|}-/,:=!<>&#~d1nu\n "),
      minLength,
    }),
  );

describe("escapeRegExp properties", () => {
  it("produces a pattern that matches the input and nothing else", async () => {
    await assert(
      property(
        textArbitrary(),
        textArbitrary(),
        constantFrom("", "u", "v"),
        (text, other, flags) => {
          const pattern = new RegExp(`^(?:${escapeRegExp(text)})$`, flags);
          expect(pattern.test(text)).toBe(true);
          expect(pattern.test(other)).toBe(other === text);
        },
      ),
    );
  });

  it("splits a text at the same places as the unescaped separator", async () => {
    await assert(
      property(array(textArbitrary()), textArbitrary(1), (parts, separator) => {
        const text = parts.join(separator);
        expect(text.split(new RegExp(escapeRegExp(separator)))).toEqual(
          text.split(separator),
        );
      }),
    );
  });

  it("is undone by removing one backslash before each escaped character", async () => {
    await assert(
      property(textArbitrary(), (text) => {
        expect(escapeRegExp(text).replaceAll(/\\(.)/g, "$1")).toBe(text);
      }),
    );
  });

  it("escapes a concatenation as the concatenation of the escaped parts", async () => {
    await assert(
      property(textArbitrary(), textArbitrary(), (left, right) => {
        expect(escapeRegExp(left + right)).toBe(
          escapeRegExp(left) + escapeRegExp(right),
        );
      }),
    );
  });
});
