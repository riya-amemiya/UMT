import { array, assert, constantFrom, property, string } from "fast-check";

import { replace } from "@/Pipe/replace";
import { pipe } from "@/Tool/pipe";

const text = string({ unit: constantFrom("a", "b", "-", "🐱") });
// String.prototype.replace gives $ sequences in the replacement a special meaning.
const plain = string({ unit: "grapheme" }).filter(
  (value) => !value.includes("$"),
);

describe("replace properties", () => {
  it("replaces only the first occurrence of a string pattern", async () => {
    await assert(
      property(
        text.filter((value) => !value.includes("-")),
        text,
        plain,
        (head, tail, replacement) => {
          expect(pipe(`${head}-${tail}`, replace("-", replacement))).toBe(
            head + replacement + tail,
          );
        },
      ),
    );
  });

  it("replaces every match of a global pattern like split and join", async () => {
    await assert(
      property(
        text,
        constantFrom("a", "ab", "-", "🐱"),
        plain,
        (value, pattern, replacement) => {
          expect(
            pipe(value, replace(new RegExp(pattern, "g"), replacement)),
          ).toBe(value.split(pattern).join(replacement));
        },
      ),
    );
  });

  it("returns the input when nothing matches", async () => {
    await assert(
      property(text, plain, (value, replacement) => {
        expect(pipe(value, replace("c", replacement))).toBe(value);
        expect(pipe(value, replace(/\d+/g, replacement))).toBe(value);
      }),
    );
  });

  it("gives the same result when an operator with a global pattern is reused", async () => {
    await assert(
      property(array(text), plain, (values, replacement) => {
        const operator = replace(/a/g, replacement);
        expect(values.map((value) => operator(value))).toEqual(
          values.map((value) => value.replaceAll("a", replacement)),
        );
      }),
    );
  });
});
