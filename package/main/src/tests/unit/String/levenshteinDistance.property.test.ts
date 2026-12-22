import { assert, constantFrom, nat, property, string } from "fast-check";

import { levenshteinDistance } from "@/String/levenshteinDistance";

const word = string({ unit: constantFrom("a", "b", "c") });
const shortWord = string({ maxLength: 5, unit: constantFrom("a", "b", "c") });

const recursiveDistance = (left: string, right: string): number => {
  if (left === "" || right === "") {
    return left.length + right.length;
  }
  return Math.min(
    recursiveDistance(left.slice(1), right) + 1,
    recursiveDistance(left, right.slice(1)) + 1,
    recursiveDistance(left.slice(1), right.slice(1)) +
      (left[0] === right[0] ? 0 : 1),
  );
};

describe("levenshteinDistance properties", () => {
  it("matches the recursive definition on short strings", async () => {
    await assert(
      property(shortWord, shortWord, (left, right) => {
        expect(levenshteinDistance(left, right)).toBe(
          recursiveDistance(left, right),
        );
      }),
    );
  });

  it("is a metric", async () => {
    await assert(
      property(word, word, word, (first, second, third) => {
        const distance = levenshteinDistance(first, second);
        expect(distance === 0).toBe(first === second);
        expect(levenshteinDistance(second, first)).toBe(distance);
        expect(levenshteinDistance(first, third)).toBeLessThanOrEqual(
          distance + levenshteinDistance(second, third),
        );
      }),
    );
  });

  it("stays between the length difference and the longer length", async () => {
    await assert(
      property(
        string({ unit: "binary" }),
        string({ unit: "binary" }),
        (left, right) => {
          const distance = levenshteinDistance(left, right);
          expect(distance).toBeGreaterThanOrEqual(
            Math.abs(left.length - right.length),
          );
          expect(distance).toBeLessThanOrEqual(
            Math.max(left.length, right.length),
          );
        },
      ),
    );
  });

  it("ignores a common prefix and a common suffix", async () => {
    await assert(
      property(word, word, word, word, (prefix, left, right, suffix) => {
        expect(
          levenshteinDistance(prefix + left + suffix, prefix + right + suffix),
        ).toBe(levenshteinDistance(left, right));
      }),
    );
  });

  it("charges one edit for each deleted UTF-16 code unit", async () => {
    await assert(
      property(string({ unit: "grapheme" }), nat(), nat(), (text, from, to) => {
        const [start, end] = [from, to]
          .map((position) => position % (text.length + 1))
          .sort((left, right) => left - right);
        expect(
          levenshteinDistance(text, text.slice(0, start) + text.slice(end)),
        ).toBe(end - start);
      }),
    );
  });
});
