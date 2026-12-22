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

  // Returns "[object Undefined]" for ("test", "toString"): the lookup reaches
  // Object.prototype. Expected "test", as for any formatter that is not found.
  it.fails("returns the value as a string for every unknown name", async () => {
    await assert(
      property(value, name, (input, formatterName) => {
        expect(applyFormatter(input, formatterName, {})).toBe(String(input));
      }),
      { examples: [["test", "toString"]] },
    );
  });

  it("returns the value as a string for names absent from the prototype chain", async () => {
    await assert(
      property(value, name, (input, formatterName) => {
        expect(applyFormatter(input, formatterName, Object.create(null))).toBe(
          String(input),
        );
      }),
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
