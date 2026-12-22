import {
  array,
  assert,
  boolean,
  constantFrom,
  double,
  oneof,
  property,
  string,
  stringMatching,
} from "fast-check";

import { applyFormatter } from "@/String/formatString/applyFormatter";

const name = stringMatching(/^\w{1,8}$/);
const value = oneof(
  string({ unit: "grapheme" }),
  double(),
  boolean(),
  constantFrom(null, undefined),
);
const bareArgument = string({ minLength: 1, unit: "grapheme" })
  .map((text) => text.replaceAll(/["'(),]/g, "").trim())
  .filter((text) => text !== "");
const showArguments = (_value: unknown, ...received: string[]) =>
  JSON.stringify(received);

describe("applyFormatter properties", () => {
  it("passes the value and the trimmed arguments to the formatter", async () => {
    await assert(
      property(
        name,
        value,
        array(bareArgument, { minLength: 1 }),
        stringMatching(/^ {0,3}$/),
        (formatterName, input, expected, padding) => {
          const calls: unknown[][] = [];
          const formatter = (...received: unknown[]) => {
            calls.push(received);
            return "formatted";
          };
          expect(
            applyFormatter(
              input,
              `${formatterName}(${expected.map((item) => padding + item + padding).join(",")})`,
              { [formatterName]: formatter },
            ),
          ).toBe("formatted");
          expect(calls).toEqual([[input, ...expected]]);
        },
      ),
    );
  });

  it("keeps commas inside quoted arguments", async () => {
    await assert(
      property(
        array(bareArgument, { minLength: 1 }),
        array(bareArgument, { minLength: 1 }),
        constantFrom('"', "'"),
        (first, second, quote) => {
          expect(
            applyFormatter(
              "",
              `show(${quote}${first.join(",")}${quote},${quote}${second.join(",")}${quote})`,
              { show: showArguments },
            ),
          ).toBe(JSON.stringify([first.join(","), second.join(",")]));
        },
      ),
    );
  });

  it("passes quoted text on unchanged, whatever spaces surround it", async () => {
    const quotedText = string({ unit: "grapheme" }).map((text) =>
      text.replaceAll(/["')]/g, ""),
    );
    await assert(
      property(
        array(quotedText, { minLength: 1 }),
        constantFrom('"', "'"),
        stringMatching(/^ {0,3}$/),
        (expected, quote, padding) => {
          expect(
            applyFormatter(
              "",
              `show(${expected.map((item) => padding + quote + item + quote + padding).join(",")})`,
              { show: showArguments },
            ),
          ).toBe(JSON.stringify(expected));
        },
      ),
    );
  });

  it("calls a formatter without arguments for a bare name or empty parentheses", async () => {
    await assert(
      property(
        name,
        value,
        constantFrom("", "()"),
        (formatterName, input, end) => {
          expect(
            applyFormatter(input, formatterName + end, {
              [formatterName]: showArguments,
            }),
          ).toBe("[]");
        },
      ),
    );
  });

  it("returns the value as a string for every unknown name", async () => {
    await assert(
      property(value, name, (input, formatterName) => {
        expect(applyFormatter(input, formatterName, {})).toBe(String(input));
      }),
      {
        examples: [
          ["test", "toString"],
          ["test", "valueOf"],
          ["test", "__proto__"],
        ],
      },
    );
  });

  it("returns the value as a string for malformed formatter syntax", async () => {
    await assert(
      property(
        value,
        name,
        constantFrom("(", ")", "(1", "()x", "-", " ", "!", "())"),
        (input, formatterName, end) => {
          expect(
            applyFormatter(input, formatterName + end, {
              [formatterName]: showArguments,
            }),
          ).toBe(String(input));
        },
      ),
    );
  });
});
