import {
  anything,
  array,
  assert,
  bigInt,
  boolean,
  constantFrom,
  double,
  integer,
  oneof,
  property,
  string,
} from "fast-check";

import { bigint } from "@/Validate/bigint";
import { boolean as booleanValidator } from "@/Validate/boolean";
import { number } from "@/Validate/number";
import { string as stringValidator } from "@/Validate/string";
import { templateLiteral } from "@/Validate/templateLiteral";

describe("templateLiteral properties", () => {
  it("matches literal parts verbatim, regex characters included", async () => {
    await assert(
      property(
        array(string({ unit: "binary" }), { maxLength: 4 }),
        oneof(string({ unit: "binary" }), string({ maxLength: 1 })),
        (parts, value) => {
          const validator = templateLiteral(parts);
          expect(validator(parts.join("") as never).validate).toBe(true);
          expect(validator(value as never).validate).toBe(
            value === parts.join(""),
          );
        },
      ),
      { examples: [[["a.c", "$^", "(x|y)*"], "abc$^x"]] },
    );
  });

  it("accepts every printed boolean, bigint and plain decimal in its slot", async () => {
    await assert(
      property(
        string(),
        boolean(),
        bigInt(),
        // From 1e21 up and below 1e-6 a number is printed with an exponent,
        // which the number slot does not accept.
        oneof(
          integer(),
          integer().map((value) => value / 1000),
        ),
        (prefix, flag, big, decimal) => {
          const validator = templateLiteral([
            prefix,
            booleanValidator(),
            "/",
            bigint(),
            "/",
            number(),
          ]);
          expect(validator(`${prefix}${flag}/${big}/${decimal}`)).toMatchObject(
            {
              validate: true,
              message: "",
            },
          );
        },
      ),
    );
  });

  it("rejects other text in the boolean, bigint and number slots", async () => {
    await assert(
      property(
        string({ unit: constantFrom("0", "1", "-", ".", "t", "rue") }),
        (value) => {
          const isNumeric = value !== "" && Number.isFinite(Number(value));
          expect(
            templateLiteral([booleanValidator()])(value as never).validate,
          ).toBe(value === "true" || value === "false");
          expect(templateLiteral([number()])(value as never).validate).toBe(
            isNumeric,
          );
          expect(templateLiteral([bigint()])(value as never).validate).toBe(
            isNumeric && !value.includes("."),
          );
          expect(
            templateLiteral([bigint()])(`${value}\n` as never).validate,
          ).toBe(false);
        },
      ),
    );
  });

  it("accepts any single line in a string slot between fixed texts", async () => {
    await assert(
      property(
        string({ minLength: 1 }),
        string({ unit: "binary" }).map((text) =>
          text.replaceAll(/[\n\r\u2028\u2029]/g, ""),
        ),
        string({ minLength: 1 }),
        string(),
        (prefix, middle, suffix, message) => {
          const validator = templateLiteral(
            [prefix, stringValidator(), suffix],
            message,
          );
          expect(validator(`${prefix}${middle}${suffix}`).validate).toBe(true);
          for (const value of [
            `${prefix}${middle}`,
            `${middle}${suffix}`,
            middle,
          ]) {
            const isMatching =
              value.length >= prefix.length + suffix.length &&
              value.startsWith(prefix) &&
              value.endsWith(suffix);
            const result = validator(value as never);
            expect(result.validate).toBe(isMatching);
            expect(result.message).toBe(isMatching ? "" : message);
          }
        },
      ),
    );
  });

  // The string slot is compiled to ".*?", which stops at line terminators, so
  // the validator returns false for text that string() and the inferred
  // template literal type accept.
  it.fails("accepts any text in a string slot", async () => {
    await assert(
      property(string({ unit: "binary" }), (value) => {
        expect(
          templateLiteral(["<", stringValidator(), ">"])(`<${value}>`).validate,
        ).toBe(true);
      }),
      { examples: [["\n"]] },
    );
  });

  it("rejects values that are not strings, even if they print as a match", async () => {
    await assert(
      property(
        oneof(
          double(),
          boolean(),
          bigInt(),
          anything().filter((value) => typeof value !== "string"),
        ),
        string(),
        (value, message) => {
          const result = templateLiteral(
            [stringValidator()],
            message,
          )(value as never);
          expect(result.validate).toBe(false);
          expect(result.message).toBe(message);
        },
      ),
    );
  });
});
