import { assert, constantFrom, nat, property, string } from "fast-check";

import { damerauLevenshteinDistance } from "@/String/damerauLevenshteinDistance";
import { levenshteinDistance } from "@/String/levenshteinDistance";

const word = string({ unit: constantFrom("a", "b", "c") });
const shortWord = string({ maxLength: 5, unit: constantFrom("a", "b", "c") });

const recursiveDistance = (left: string, right: string): number => {
  if (left === "" || right === "") {
    return left.length + right.length;
  }
  const candidates = [
    recursiveDistance(left.slice(1), right) + 1,
    recursiveDistance(left, right.slice(1)) + 1,
    recursiveDistance(left.slice(1), right.slice(1)) +
      (left[0] === right[0] ? 0 : 1),
  ];
  if (
    left.length > 1 &&
    right.length > 1 &&
    left[0] === right[1] &&
    left[1] === right[0]
  ) {
    candidates.push(recursiveDistance(left.slice(2), right.slice(2)) + 1);
  }
  return Math.min(...candidates);
};

describe("damerauLevenshteinDistance properties", () => {
  it("matches the recursive optimal string alignment on short strings", async () => {
    await assert(
      property(shortWord, shortWord, (left, right) => {
        expect(damerauLevenshteinDistance(left, right)).toBe(
          recursiveDistance(left, right),
        );
      }),
      { examples: [["ca", "abc"]] },
    );
  });

  // Optimal string alignment does not satisfy the triangle inequality, so only
  // the other metric axioms are checked.
  it("is symmetric and zero only for equal strings", async () => {
    await assert(
      property(word, word, (left, right) => {
        const distance = damerauLevenshteinDistance(left, right);
        expect(distance === 0).toBe(left === right);
        expect(damerauLevenshteinDistance(right, left)).toBe(distance);
      }),
    );
  });

  it("lies between the length difference and the Levenshtein distance", async () => {
    await assert(
      property(word, word, (left, right) => {
        const distance = damerauLevenshteinDistance(left, right);
        expect(distance).toBeGreaterThanOrEqual(
          Math.abs(left.length - right.length),
        );
        expect(distance).toBeLessThanOrEqual(levenshteinDistance(left, right));
        expect(distance * 2).toBeGreaterThanOrEqual(
          levenshteinDistance(left, right),
        );
      }),
    );
  });

  it("charges one edit for swapping two different adjacent code units", async () => {
    await assert(
      property(
        string({ minLength: 2, unit: "grapheme" }),
        nat(),
        (text, seed) => {
          const at = seed % (text.length - 1);
          expect(
            damerauLevenshteinDistance(
              text,
              text.slice(0, at) + text[at + 1] + text[at] + text.slice(at + 2),
            ),
          ).toBe(text[at] === text[at + 1] ? 0 : 1);
        },
      ),
    );
  });
});
