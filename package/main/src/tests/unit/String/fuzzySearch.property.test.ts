import {
  array,
  assert,
  constantFrom,
  double,
  property,
  string,
} from "fast-check";

import { fuzzySearch } from "@/String/fuzzySearch";
import { stringSimilarity } from "@/String/stringSimilarity";

const word = string({ unit: constantFrom("a", "b", "A", "B", "é", "😀") });
const query = string({
  minLength: 1,
  unit: constantFrom("a", "b", "A", "B", "é", "😀"),
});
const threshold = double({ max: 1, min: 0, noNaN: true });

describe("fuzzySearch properties", () => {
  // Returns [] for ("hello", ["helo"], 0.8) although "helo" scores 0.8: the
  // allowed distance is floor(5 * (1 - 0.8)) = floor(0.9999999999999998) = 0.
  it.fails("finds every item whose score reaches the threshold", async () => {
    await assert(
      property(query, array(word), threshold, (text, items, limit) => {
        expect(
          fuzzySearch(text, items, limit)
            .map(({ item }) => item)
            .sort(),
        ).toEqual(
          items
            .filter(
              (item) =>
                stringSimilarity(text.toLowerCase(), item.toLowerCase()) >=
                limit,
            )
            .sort(),
        );
      }),
      { examples: [["hello", ["helo"], 0.8]] },
    );
  });

  it("splits items at the threshold, up to rounding noise at the boundary", async () => {
    await assert(
      property(query, array(word), threshold, (text, items, limit) => {
        const found = fuzzySearch(text, items, limit).map(({ item }) => item);
        for (const item of items) {
          const score = stringSimilarity(
            text.toLowerCase(),
            item.toLowerCase(),
          );
          if (Math.abs(score - limit) > 1e-9) {
            expect(found.filter((other) => other === item)).toHaveLength(
              score > limit
                ? items.filter((other) => other === item).length
                : 0,
            );
          }
        }
      }),
    );
  });

  // Returns a score of 1 for ("İa", ["İb"]): "İ" grows to two code units in
  // lower case, but the comparison stops at the original length.
  it.fails("gives a score of 1 only to items equal in lower case", async () => {
    await assert(
      property(
        string({ minLength: 1, unit: "grapheme" }),
        array(string({ unit: "grapheme" })),
        (text, items) => {
          for (const { item, score } of fuzzySearch(text, items, 0)) {
            expect(score === 1).toBe(item.toLowerCase() === text.toLowerCase());
          }
        },
      ),
      { examples: [["İa", ["İb"]]] },
    );
  });

  it("scores by case-insensitive similarity, best match first", async () => {
    await assert(
      property(query, array(word), (text, items) => {
        const results = fuzzySearch(text, items, 0);
        expect(results).toHaveLength(items.length);
        for (const { item, score } of results) {
          expect(score).toBe(
            stringSimilarity(text.toLowerCase(), item.toLowerCase()),
          );
        }
        const scores = results.map(({ score }) => score);
        expect(scores).toEqual([...scores].sort((left, right) => right - left));
      }),
    );
  });

  it("finds nothing for an empty query", async () => {
    await assert(
      property(array(word), threshold, (items, limit) => {
        expect(fuzzySearch("", items, limit)).toEqual([]);
      }),
    );
  });
});
