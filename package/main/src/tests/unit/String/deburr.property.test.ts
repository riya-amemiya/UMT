import {
  array,
  assert,
  constantFrom,
  property,
  string,
  stringMatching,
  tuple,
} from "fast-check";

import { deburr } from "@/String/deburr";

describe("deburr properties", () => {
  it("strips any combining accents placed on ASCII letters", async () => {
    await assert(
      property(
        array(
          tuple(
            stringMatching(/^[A-Za-z]$/),
            string({
              maxLength: 3,
              unit: constantFrom(
                "\u0300",
                "\u0301",
                "\u0302",
                "\u0303",
                "\u0308",
                "\u030A",
                "\u030C",
                "\u0323",
                "\u0327",
                "\u0328",
              ),
            }),
          ),
        ),
        (pairs) => {
          const accented = pairs.map((pair) => pair.join("")).join("");
          const plain = pairs.map(([letter]) => letter).join("");
          expect(deburr(accented)).toBe(plain);
          expect(deburr(accented.normalize("NFC"))).toBe(plain);
        },
      ),
    );
  });

  // Returns "" for "^": \p{Diacritic} also holds the ASCII characters "^" and
  // "`", which are not combining marks. Expected "^".
  it.fails("keeps printable ASCII text unchanged", async () => {
    await assert(
      property(string(), (text) => {
        expect(deburr(text)).toBe(text);
      }),
      { examples: [["^"]] },
    );
  });

  it("keeps printable ASCII text without ^ and ` unchanged", async () => {
    await assert(
      property(
        string().map((text) => text.replaceAll(/[`^]/g, "")),
        (text) => {
          expect(deburr(text)).toBe(text);
        },
      ),
    );
  });

  // Returns "コヒ" for "コーヒー": the prolonged sound mark is a letter with the
  // Diacritic property, not a combining mark. Expected "コーヒー".
  it.fails("keeps katakana without voiced marks unchanged", async () => {
    await assert(
      property(string({ unit: constantFrom("コ", "ヒ", "ー") }), (text) => {
        expect(deburr(text)).toBe(text);
      }),
      { examples: [["コーヒー"]] },
    );
  });

  it("is idempotent and gives canonically equivalent text one result", async () => {
    await assert(
      property(string({ unit: "grapheme" }), (text) => {
        expect(deburr(deburr(text))).toBe(deburr(text));
        expect(deburr(text.normalize("NFC"))).toBe(
          deburr(text.normalize("NFD")),
        );
      }),
    );
  });
});
