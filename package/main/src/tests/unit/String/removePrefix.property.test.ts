import { assert, constantFrom, property, string, tuple } from "fast-check";

import { removePrefix } from "@/String/removePrefix";

const overlapping = string({ maxLength: 4, unit: constantFrom("a", "b") });

describe("removePrefix properties", () => {
  it("removes the prefix exactly once", async () => {
    await assert(
      property(overlapping, overlapping, (rest, prefix) => {
        expect(removePrefix(prefix + rest, prefix)).toBe(rest);
      }),
    );
  });

  it("removes a prefix made of any characters", async () => {
    await assert(
      property(
        string({ unit: "grapheme" }),
        string({ unit: "grapheme" }),
        (rest, prefix) => {
          expect(removePrefix(prefix + rest, prefix)).toBe(rest);
        },
      ),
    );
  });

  it("returns text without the prefix unchanged", async () => {
    await assert(
      property(
        tuple(overlapping, overlapping).filter(
          ([text, prefix]) => !text.startsWith(prefix),
        ),
        ([text, prefix]) => {
          expect(removePrefix(text, prefix)).toBe(text);
        },
      ),
    );
  });
});
