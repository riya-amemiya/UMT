import {
  anything,
  array,
  assert,
  boolean,
  func,
  integer,
  object,
  oneof,
  property,
  string,
} from "fast-check";

import {
  any,
  arrayOf,
  bigint,
  boolean as booleanValidator,
  date,
  file,
  func as functionValidator,
  instanceOf,
  intersection,
  literal,
  map,
  never,
  nullable,
  number,
  object as objectValidator,
  omitKeys,
  optional,
  partial,
  pickKeys,
  record,
  required,
  setOf,
  string as stringValidator,
  templateLiteral,
  tuple,
  union,
  unknown,
} from "@/Validate";
import {
  attachStandard,
  STANDARD_SCHEMA_VENDOR,
} from "@/Validate/standardSchema";

describe("attachStandard properties", () => {
  it("translates the verdict and message of any validator", async () => {
    await assert(
      property(
        func<[unknown], boolean>(boolean()),
        string(),
        anything(),
        (isAccepted, message, value) => {
          const result = attachStandard((candidate: unknown) => ({
            validate: isAccepted(candidate),
            message,
            type: candidate,
          }))["~standard"].validate(value);
          if (isAccepted(value)) {
            expect("value" in result && Object.is(result.value, value)).toBe(
              true,
            );
            expect("issues" in result).toBe(false);
          } else {
            expect(result).toEqual({
              issues: [{ message: message || "Validation failed" }],
            });
          }
        },
      ),
    );
  });

  it("returns the validator itself, still callable as before", async () => {
    await assert(
      property(
        func<[unknown], boolean>(boolean()),
        anything(),
        (isAccepted, value) => {
          const validator = (candidate: unknown) => ({
            validate: isAccepted(candidate),
            message: "",
            type: candidate,
          });
          const before = validator(value).validate;
          const attached = attachStandard(validator);
          expect(attached).toBe(validator);
          expect(attached(value).validate).toBe(before);
          expect(attached["~standard"]).toMatchObject({
            version: 1,
            vendor: STANDARD_SCHEMA_VENDOR,
          });
        },
      ),
    );
  });

  it("agrees with the direct call of every validator factory", async () => {
    const shape = objectValidator(
      { a: stringValidator([], "a"), b: optional(number([], "b")) },
      "not an object",
    );
    const validators = [
      any(),
      arrayOf(number([], "not a number"), "not an array"),
      bigint([], "not a bigint"),
      booleanValidator("not a boolean"),
      date("not a date"),
      file("not a file"),
      functionValidator(undefined, "not a function"),
      instanceOf(Map, "not an instance"),
      intersection(shape, record(stringValidator(), unknown())),
      literal(0, "not zero"),
      map(stringValidator(), number(), "not a map"),
      never("never"),
      nullable(stringValidator([], "not a nullable string")),
      number([], "not a number"),
      shape,
      omitKeys(shape, ["a"], "not an object"),
      optional(stringValidator([], "not an optional string")),
      partial(shape, "not an object"),
      pickKeys(shape, ["a"], "not an object"),
      record(stringValidator(), number([], "not a number"), "not a record"),
      required(shape, "not an object"),
      setOf(number([], "not a number"), "not a set"),
      stringValidator([], "not a string"),
      templateLiteral([number()], "not numeric"),
      tuple([number([], "not a number")], "not a tuple"),
      union(stringValidator(), number([], "neither")),
      unknown(),
    ];
    await assert(
      property(
        oneof(
          anything({
            withBigInt: true,
            withDate: true,
            withMap: true,
            withSet: true,
          }),
          array(integer(), { maxLength: 2 }),
          object({ key: string({ maxLength: 1 }), maxDepth: 0 }),
          string().map((a) => ({ a, b: a.length })),
          integer().map(String),
        ),
        (value) => {
          for (const validator of validators) {
            const direct = validator(value as never);
            const standard = validator["~standard"].validate(value);
            if (direct.validate) {
              expect(
                "value" in standard && Object.is(standard.value, value),
              ).toBe(true);
            } else {
              expect(standard).toEqual({
                issues: [{ message: direct.message || "Validation failed" }],
              });
            }
          }
        },
      ),
    );
  });
});
