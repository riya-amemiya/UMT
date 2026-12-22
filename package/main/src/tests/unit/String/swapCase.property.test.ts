import { assert, property, string } from "fast-check";

import { swapCase } from "@/String/swapCase";

const text = string({ unit: "grapheme" });

describe("swapCase properties", () => {
  it("is its own inverse on ASCII text", async () => {
    await assert(
      property(string(), (value) => {
        expect(swapCase(swapCase(value))).toBe(value);
      }),
    );
  });

  it("turns every ASCII letter into its other case", async () => {
    await assert(
      property(string(), (value) => {
        const swapped = swapCase(value);
        expect(swapped.toLowerCase()).toBe(value.toLowerCase());
        for (const [index, char] of [...value].entries()) {
          expect(swapped[index] !== char).toBe(/[A-Za-z]/.test(char));
        }
      }),
    );
  });

  it("swaps each part of a concatenation on its own", async () => {
    await assert(
      property(text, text, (left, right) => {
        expect(swapCase(left + right)).toBe(swapCase(left) + swapCase(right));
      }),
    );
  });

  it("keeps characters without case unchanged", async () => {
    await assert(
      property(
        string({ unit: "binary" }).map((value) =>
          [...value]
            .filter((char) => char.toLowerCase() === char.toUpperCase())
            .join(""),
        ),
        (value) => {
          expect(swapCase(value)).toBe(value);
        },
      ),
    );
  });
});
