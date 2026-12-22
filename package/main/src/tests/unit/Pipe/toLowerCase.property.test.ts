import { assert, property, string } from "fast-check";

import { toLowerCase } from "@/Pipe/toLowerCase";
import { pipe } from "@/Tool/pipe";

const isBetween = (character: string, first: string, last: string): boolean =>
  character >= first && character <= last;

describe("toLowerCase properties", () => {
  it("shifts exactly the ASCII letters of the other case in an ASCII string", async () => {
    await assert(
      property(string({ unit: "binary-ascii" }), (value) => {
        expect(pipe(value, toLowerCase())).toBe(
          Array.from(value, (character) =>
            isBetween(character, "A", "Z")
              ? String.fromCharCode(character.charCodeAt(0) + 32)
              : character,
          ).join(""),
        );
      }),
    );
  });

  it("is idempotent for any text", async () => {
    await assert(
      property(string({ unit: "binary" }), (value) => {
        const once = pipe(value, toLowerCase());
        expect(pipe(once, toLowerCase())).toBe(once);
      }),
    );
  });

  it("gives the same result for both cases of an ASCII string", async () => {
    await assert(
      property(string({ unit: "binary-ascii" }), (value) => {
        expect(pipe(value.toUpperCase(), toLowerCase())).toBe(
          pipe(value, toLowerCase()),
        );
      }),
    );
  });
});
