import {
  array,
  assert,
  boolean,
  constantFrom,
  date as dateArbitrary,
  double,
  integer,
  maxSafeInteger,
  oneof,
  property,
  string,
  stringMatching,
  tuple,
  uniqueArray,
} from "fast-check";

import { formatString } from "@/String/formatString";

const identifier = stringMatching(/^[a-z]\w{0,8}$/);
// U+0000 and U+0001 stand for escaped braces inside formatString.
const text = string({ unit: "binary" }).map((value) =>
  value.replaceAll("\u0000", "").replaceAll("\u0001", ""),
);
const literal = text.map((value) => value.replaceAll(/[{}]/g, ""));
const value = oneof(text, integer(), double(), boolean());
const parts = array(tuple(literal, value), { minLength: 1 });

describe("formatString properties", () => {
  it("inserts indexed values between the literal parts", async () => {
    await assert(
      property(parts, literal, (entries, tail) => {
        expect(
          formatString(
            entries.map(([before], index) => `${before}{${index}}`).join("") +
              tail,
            ...entries.map(([, item]) => item),
          ),
        ).toBe(
          entries.map(([before, item]) => before + String(item)).join("") +
            tail,
        );
      }),
      {
        examples: [
          [
            [
              ["", "{1}"],
              ["", "$&"],
            ],
            "",
          ],
        ],
      },
    );
  });

  it("inserts named values between the literal parts", async () => {
    await assert(
      property(
        uniqueArray(tuple(identifier, literal, value), {
          selector: ([name]) => name,
        }),
        (entries) => {
          expect(
            formatString(
              entries.map(([name, before]) => `${before}{${name}}`).join(""),
              Object.fromEntries(entries.map(([name, , item]) => [name, item])),
            ),
          ).toBe(
            entries.map(([, before, item]) => before + String(item)).join(""),
          );
        },
      ),
    );
  });

  // Returns "{" for ("{0}", "\u0000"): the value is caught by the step that
  // turns the internal brace markers back into braces. Expected "\u0000".
  it.fails("inserts any string verbatim", async () => {
    await assert(
      property(string({ unit: "binary" }), (item) => {
        expect(formatString("{0}", item)).toBe(item);
      }),
      { examples: [["\u0000"]] },
    );
  });

  it("returns text with doubled braces as the original text", async () => {
    await assert(
      property(
        array(oneof(text, constantFrom("{", "}", "{0}", "{name}"))),
        (chunks) => {
          const original = chunks.join("");
          expect(
            formatString(original.replaceAll("{", "{{").replaceAll("}", "}}"), {
              name: "replaced",
            }),
          ).toBe(original);
        },
      ),
    );
  });

  it("uses the default for a missing or null value and otherwise ignores it", async () => {
    const fallback = literal.map((item) => item.replaceAll("|", "").trim());
    await assert(
      property(identifier, fallback, value, (name, other, item) => {
        const template = `{${name}|${other}}`;
        expect(formatString(template, Object.create(null))).toBe(other);
        expect(formatString(template, { [name]: null })).toBe(other);
        expect(formatString(template, { [name]: item })).toBe(String(item));
      }),
    );
  });

  it("leaves placeholders without a value and without a default as they are", async () => {
    await assert(
      property(
        identifier,
        literal,
        integer({ min: 1 }),
        (name, tail, index) => {
          expect(formatString(`{${name}}${tail}`, Object.create(null))).toBe(
            `{${name}}${tail}`,
          );
          expect(formatString(`{${index}}${tail}`, "only")).toBe(
            `{${index}}${tail}`,
          );
        },
      ),
    );
  });

  it("applies the case, pad and plural formatters", async () => {
    await assert(
      property(
        text,
        integer({ max: 5, min: -5 }),
        integer({ max: 20, min: 0 }),
        constantFrom("0", "#", "ab"),
        (item, count, length, char) => {
          expect(formatString("{item:upper}|{item:lower}", { item })).toBe(
            `${item.toUpperCase()}|${item.toLowerCase()}`,
          );
          expect(formatString(`{item:pad(${length},${char})}`, { item })).toBe(
            item.padStart(length, char),
          );
          expect(formatString("{count:plural(item,items)}", { count })).toBe(
            count === 1 ? "item" : "items",
          );
        },
      ),
    );
  });

  it("groups digits of numbers and currencies without losing any", async () => {
    await assert(
      property(maxSafeInteger(), (amount) => {
        expect(
          Number(
            formatString("{amount:number}", { amount }).replaceAll(",", ""),
          ),
        ).toBe(amount);
        expect(
          formatString("{amount:currency(en-US,JPY)}", { amount }).replaceAll(
            /[^\d]/g,
            "",
          ),
        ).toBe(String(Math.abs(amount)));
      }),
    );
  });

  it("formats a Date and its ISO string alike", async () => {
    await assert(
      property(dateArbitrary({ noInvalidDate: true }), (date) => {
        const iso = date.toISOString();
        expect(formatString("{date:date(en-US,iso)}", { date })).toBe(iso);
        expect(formatString("{date:date(en-US,iso)}", { date: iso })).toBe(iso);
        for (const formatter of ["date", "time", "date(ja-JP,time)"]) {
          expect(formatString(`{date:${formatter}}`, { date })).toBe(
            formatString(`{date:${formatter}}`, { date: iso }),
          );
        }
        expect(formatString("{date:time}", { date })).toBe(
          formatString("{date:date(en-US,time)}", { date }),
        );
      }),
    );
  });

  it("prefers a custom formatter over a built-in one", async () => {
    await assert(
      property(
        constantFrom("upper", "pad", "custom"),
        text,
        text,
        (name, item, suffix) => {
          expect(
            formatString(
              `{item:${name}}`,
              { item },
              { formatters: { [name]: (input) => String(input) + suffix } },
            ),
          ).toBe(item + suffix);
        },
      ),
    );
  });
});
