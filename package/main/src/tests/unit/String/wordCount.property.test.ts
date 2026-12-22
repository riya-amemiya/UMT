import {
  array,
  assert,
  constantFrom,
  property,
  string,
  tuple,
} from "fast-check";

import { wordCount } from "@/String/wordCount";

const separator = string({
  minLength: 1,
  unit: string({ maxLength: 1, minLength: 1, unit: "binary" }).filter(
    (char) => !/[\p{L}\p{M}\p{N}]/u.test(char),
  ),
});
const word = string({
  minLength: 1,
  unit: constantFrom("a", "é", "e\u0301", "日", "か\u3099", "7"),
});
const text = string({ unit: "grapheme" });

describe("wordCount properties", () => {
  it("counts the words placed between separators", async () => {
    await assert(
      property(array(tuple(separator, word)), separator, (pairs, tail) => {
        expect(
          wordCount(pairs.map((pair) => pair.join("")).join("") + tail),
        ).toBe(pairs.length);
      }),
    );
  });

  it("adds up over texts joined by a space", async () => {
    await assert(
      property(text, text, (left, right) => {
        expect(wordCount(`${left} ${right}`)).toBe(
          wordCount(left) + wordCount(right),
        );
      }),
    );
  });

  it("is 0 exactly for text without letters and numbers", async () => {
    await assert(
      property(text, (value) => {
        expect(wordCount(value) === 0).toBe(!/[\p{L}\p{N}]/u.test(value));
      }),
    );
  });
});
