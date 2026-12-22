import { assert, constantFrom, property, string, tuple } from "fast-check";

import { removeSuffix } from "@/String/removeSuffix";

const overlapping = string({ maxLength: 4, unit: constantFrom("a", "b") });

describe("removeSuffix properties", () => {
  it("removes the suffix exactly once", async () => {
    await assert(
      property(overlapping, overlapping, (rest, suffix) => {
        expect(removeSuffix(rest + suffix, suffix)).toBe(rest);
      }),
    );
  });

  it("removes a suffix made of any characters", async () => {
    await assert(
      property(
        string({ unit: "grapheme" }),
        string({ unit: "grapheme" }),
        (rest, suffix) => {
          expect(removeSuffix(rest + suffix, suffix)).toBe(rest);
        },
      ),
    );
  });

  it("returns text without the suffix unchanged", async () => {
    await assert(
      property(
        tuple(overlapping, overlapping).filter(
          ([text, suffix]) => !text.endsWith(suffix),
        ),
        ([text, suffix]) => {
          expect(removeSuffix(text, suffix)).toBe(text);
        },
      ),
    );
  });
});
