import { assert, property, string } from "fast-check";

import { reverseString } from "@/String/reverseString";

const text = string({ unit: "binary" });

describe("reverseString properties", () => {
  it("is its own inverse", async () => {
    await assert(
      property(text, (value) => {
        expect(reverseString(reverseString(value))).toBe(value);
      }),
    );
  });

  it("reverses a concatenation as the swapped reversed parts", async () => {
    await assert(
      property(text, text, (left, right) => {
        expect(reverseString(left + right)).toBe(
          reverseString(right) + reverseString(left),
        );
      }),
    );
  });

  it("puts the code point at each position at the mirrored one", async () => {
    await assert(
      property(text, (value) => {
        const reversed = [...reverseString(value)];
        for (const [index, char] of [...value].entries()) {
          expect(reversed.at(-1 - index)).toBe(char);
        }
        expect(reverseString(value)).toHaveLength(value.length);
      }),
    );
  });
});
