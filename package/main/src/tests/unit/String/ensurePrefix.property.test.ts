import { assert, constantFrom, property, string } from "fast-check";

import { ensurePrefix } from "@/String/ensurePrefix";

const overlapping = string({ maxLength: 4, unit: constantFrom("a", "b") });

describe("ensurePrefix properties", () => {
  it("adds the prefix only when it is missing", async () => {
    await assert(
      property(overlapping, overlapping, (text, prefix) => {
        expect(ensurePrefix(text, prefix)).toBe(
          text.startsWith(prefix) ? text : prefix + text,
        );
      }),
    );
  });

  it("keeps text that already starts with the prefix", async () => {
    await assert(
      property(
        string({ unit: "grapheme" }),
        string({ unit: "grapheme" }),
        (rest, prefix) => {
          expect(ensurePrefix(prefix + rest, prefix)).toBe(prefix + rest);
        },
      ),
    );
  });

  it("is idempotent and always starts with the prefix", async () => {
    await assert(
      property(
        string({ unit: "binary" }),
        string({ unit: "binary" }),
        (text, prefix) => {
          const ensured = ensurePrefix(text, prefix);
          expect(ensured.startsWith(prefix)).toBe(true);
          expect(ensurePrefix(ensured, prefix)).toBe(ensured);
        },
      ),
    );
  });
});
