import { assert, constantFrom, nat, property, string } from "fast-check";

import { join } from "@/Pipe/join";
import { split } from "@/Pipe/split";
import { pipe } from "@/Tool/pipe";

const text = string({ unit: constantFrom("a", "b", ",", "🐱") });
const separator = constantFrom(",", "a", "aa", "ab", "🐱", "");

describe("split properties", () => {
  it("restores the string when the parts are joined with the separator", async () => {
    await assert(
      property(
        string({ unit: "binary" }),
        string({ unit: "binary", maxLength: 2 }),
        (value, glue) => {
          expect(pipe(value, split(glue), join(glue))).toBe(value);
        },
      ),
    );
    await assert(
      property(text, separator, (value, glue) => {
        expect(pipe(value, split(glue), join(glue))).toBe(value);
      }),
    );
  });

  it("returns no part that contains a non-empty separator", async () => {
    await assert(
      property(
        text,
        separator.filter((glue) => glue.length > 0),
        (value, glue) => {
          expect(
            pipe(value, split(glue)).filter((part) => part.includes(glue)),
          ).toEqual([]);
        },
      ),
    );
  });

  it("returns the first parts when a limit is given", async () => {
    await assert(
      property(text, separator, nat(10), (value, glue, limit) => {
        expect(pipe(value, split(glue, limit))).toEqual(
          pipe(value, split(glue)).slice(0, limit),
        );
      }),
    );
  });

  it("splits by a regular expression like by the string it matches", async () => {
    await assert(
      property(
        text,
        constantFrom(",", "a", "aa", "ab"),
        nat(10),
        (value, glue, limit) => {
          expect(pipe(value, split(new RegExp(glue)))).toEqual(
            pipe(value, split(glue)),
          );
          expect(pipe(value, split(new RegExp(glue), limit))).toEqual(
            pipe(value, split(glue, limit)),
          );
        },
      ),
    );
  });
});
