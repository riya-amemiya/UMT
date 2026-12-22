import { assert, constantFrom, property, string } from "fast-check";

import { ensureSuffix } from "@/String/ensureSuffix";

const overlapping = string({ maxLength: 4, unit: constantFrom("a", "b") });

describe("ensureSuffix properties", () => {
  it("adds the suffix only when it is missing", async () => {
    await assert(
      property(overlapping, overlapping, (text, suffix) => {
        expect(ensureSuffix(text, suffix)).toBe(
          text.endsWith(suffix) ? text : text + suffix,
        );
      }),
    );
  });

  it("keeps text that already ends with the suffix", async () => {
    await assert(
      property(
        string({ unit: "grapheme" }),
        string({ unit: "grapheme" }),
        (rest, suffix) => {
          expect(ensureSuffix(rest + suffix, suffix)).toBe(rest + suffix);
        },
      ),
    );
  });

  it("is idempotent and always ends with the suffix", async () => {
    await assert(
      property(
        string({ unit: "binary" }),
        string({ unit: "binary" }),
        (text, suffix) => {
          const ensured = ensureSuffix(text, suffix);
          expect(ensured.endsWith(suffix)).toBe(true);
          expect(ensureSuffix(ensured, suffix)).toBe(ensured);
        },
      ),
    );
  });
});
