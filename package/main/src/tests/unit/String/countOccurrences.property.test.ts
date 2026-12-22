import {
  array,
  assert,
  constantFrom,
  property,
  string,
  stringMatching,
} from "fast-check";

import { countOccurrences } from "@/String/countOccurrences";

const overlappingText = string({ unit: constantFrom("a", "b") });

describe("countOccurrences properties", () => {
  it("matches the number of pieces String#split produces", async () => {
    await assert(
      property(
        overlappingText,
        string({ maxLength: 3, minLength: 1, unit: constantFrom("a", "b") }),
        (text, search) => {
          expect(countOccurrences(text, search)).toBe(
            text.split(search).length - 1,
          );
        },
      ),
      { examples: [["aaaaa", "aa"]] },
    );
  });

  it("counts the copies placed between unrelated gaps", async () => {
    await assert(
      property(
        stringMatching(/^[ab]{1,4}$/),
        array(string({ maxLength: 3, unit: constantFrom("-", "あ", "😀") }), {
          minLength: 1,
        }),
        (search, gaps) => {
          expect(countOccurrences(gaps.join(search), search)).toBe(
            gaps.length - 1,
          );
        },
      ),
    );
  });

  it("returns 0 for an empty search string", async () => {
    await assert(
      property(string({ unit: "binary" }), (text) => {
        expect(countOccurrences(text, "")).toBe(0);
      }),
    );
  });
});
