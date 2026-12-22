import { assert, constantFrom, property, string } from "fast-check";

import { levenshteinDistance } from "@/String/levenshteinDistance";
import { stringSimilarity } from "@/String/stringSimilarity";

const word = string({ unit: constantFrom("a", "b", "c", "😀") });

describe("stringSimilarity properties", () => {
  it("is symmetric and stays between 0 and 1", async () => {
    await assert(
      property(word, word, (left, right) => {
        const similarity = stringSimilarity(left, right);
        expect(stringSimilarity(right, left)).toBe(similarity);
        expect(similarity).toBeGreaterThanOrEqual(0);
        expect(similarity).toBeLessThanOrEqual(1);
      }),
    );
  });

  it("is 1 exactly for identical strings", async () => {
    await assert(
      property(word, word, (left, right) => {
        expect(stringSimilarity(left, left)).toBe(1);
        expect(stringSimilarity(left, right) === 1).toBe(left === right);
      }),
    );
  });

  it("is 0 for strings that share no code unit", async () => {
    await assert(
      property(
        string({ minLength: 1, unit: constantFrom("a", "b") }),
        string({ unit: constantFrom("c", "あ") }),
        (left, right) => {
          expect(stringSimilarity(left, right)).toBe(0);
        },
      ),
    );
  });

  it("gives back the Levenshtein distance when scaled by the longer length", async () => {
    await assert(
      property(word, word, (left, right) => {
        expect(
          Math.round(
            (1 - stringSimilarity(left, right)) *
              Math.max(left.length, right.length),
          ),
        ).toBe(levenshteinDistance(left, right));
      }),
    );
  });
});
