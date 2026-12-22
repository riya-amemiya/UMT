import {
  array,
  assert,
  constantFrom,
  integer,
  nat,
  oneof,
  property,
  string,
} from "fast-check";

import { indent } from "@/String/indent";

const text = array(
  oneof(
    string({ unit: "grapheme" }),
    string({ unit: constantFrom(" ", "\t") }),
  ),
).map((lines) => lines.join("\n"));
const unit = string({ maxLength: 3, unit: "grapheme" });

describe("indent properties", () => {
  it("prefixes every non-empty line and leaves empty lines alone", async () => {
    await assert(
      property(text, nat(6), unit, (value, count, char) => {
        const original = value.split("\n");
        const indented = indent(value, count, char).split("\n");
        expect(indented).toHaveLength(original.length);
        for (const [index, line] of indented.entries()) {
          expect(line).toBe(
            original[index] === ""
              ? ""
              : Array.from({ length: count }, () => char).join("") +
                  original[index],
          );
        }
      }),
    );
  });

  it("adds up counts when applied twice", async () => {
    await assert(
      property(
        text,
        nat(6),
        nat(6),
        constantFrom(" ", "\t", "ab"),
        (value, first, second, char) => {
          expect(indent(indent(value, first, char), second, char)).toBe(
            indent(value, first + second, char),
          );
        },
      ),
    );
  });

  it("returns the text unchanged for zero and negative counts", async () => {
    await assert(
      property(text, integer({ max: 0 }), (value, count) => {
        expect(indent(value, count)).toBe(value);
      }),
    );
  });
});
