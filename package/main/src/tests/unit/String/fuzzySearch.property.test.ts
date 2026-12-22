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

const word = string({ unit: constantFrom("a", "b", "A", "é", "İ", "😀") });
const query = string({
  minLength: 1,
  unit: constantFrom("a", "b", "A", "é", "İ", "😀"),
});
const threshold = double({ max: 1, min: 0, noNaN: true });

describe("fuzzySearch properties", () => {
  it("finds the items whose score reaches the threshold and no others", async () => {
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

  it("gives a score of 1 only to items equal in lower case", async () => {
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
