import { assert, property, string } from "fast-check";

import { toUpperCase } from "@/Pipe/toUpperCase";
import { pipe } from "@/Tool/pipe";

const isBetween = (character: string, first: string, last: string): boolean =>
  character >= first && character <= last;

describe("toUpperCase properties", () => {
  it("shifts exactly the ASCII letters of the other case in an ASCII string", async () => {
    await assert(
      property(string({ unit: "binary-ascii" }), (value) => {
        expect(pipe(value, toUpperCase())).toBe(
          Array.from(value, (character) =>
            isBetween(character, "a", "z")
              ? String.fromCharCode(character.charCodeAt(0) - 32)
              : character,
          ).join(""),
        );
      }),
    );
  });

  it("is idempotent for any text", async () => {
    await assert(
      property(string({ unit: "binary" }), (value) => {
        const once = pipe(value, toUpperCase());
        expect(pipe(once, toUpperCase())).toBe(once);
      }),
    );
  });

  it("gives the same result for both cases of an ASCII string", async () => {
    await assert(
      property(string({ unit: "binary-ascii" }), (value) => {
        expect(pipe(value.toLowerCase(), toUpperCase())).toBe(
          pipe(value, toUpperCase()),
        );
      }),
    );
  });
});
