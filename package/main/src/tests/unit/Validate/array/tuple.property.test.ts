import {
  anything,
  array,
  assert,
  boolean,
  integer,
  oneof,
  property,
  string,
  tuple as tupleArbitrary,
} from "fast-check";

import { arrayOf } from "@/Validate/array/arrayOf";
import { tuple } from "@/Validate/array/tuple";
import { boolean as booleanValidator } from "@/Validate/boolean";
import { number } from "@/Validate/number";
import { string as stringValidator } from "@/Validate/string";

describe("tuple properties", () => {
  it("validates each position with the validator at that position", async () => {
    const validator = tuple(
      [stringValidator([], "0"), number([], "1"), booleanValidator("2")],
      "not a triple",
    );
    await assert(
      property(
        tupleArbitrary(
          oneof(string(), anything()),
          oneof(integer(), anything()),
          oneof(boolean(), anything()),
        ),
        (values) => {
          const failure = ["string", "number", "boolean"].findIndex(
            (type, index) => typeof values[index] !== type,
          );
          const result = validator(values as [string, number, boolean]);
          expect(result.validate).toBe(failure === -1);
          expect(result.message).toBe(failure === -1 ? "" : String(failure));
          expect(result.type).toBe(values);
        },
      ),
    );
  });

  it("accepts only arrays with as many elements as validators", async () => {
    await assert(
      property(
        array(string(), { maxLength: 4 }),
        integer({ min: 0, max: 4 }),
        string(),
        (values, length, message) => {
          const result = tuple(
            Array.from({ length }, () => stringValidator()),
            message,
          )(values);
          expect(result.validate).toBe(values.length === length);
          expect(result.message).toBe(result.validate ? "" : message);
        },
      ),
    );
  });

  it("agrees with arrayOf when every position has the same validator", async () => {
    await assert(
      property(array(oneof(integer(), string())), (values) => {
        const validator = number([], "not a number");
        const actual = tuple(values.map(() => validator))(values as number[]);
        const expected = arrayOf(validator)(values as number[]);
        expect(actual.validate).toBe(expected.validate);
        expect(actual.message).toBe(expected.message);
      }),
    );
  });

  it("rejects values that are not arrays with its own message", async () => {
    await assert(
      property(
        oneof(
          anything().filter((value) => !Array.isArray(value)),
          string().map((value) => ({ 0: value, length: 1 })),
        ),
        string(),
        (value, message) => {
          const result = tuple([stringValidator()], message)(value as never);
          expect(result.validate).toBe(false);
          expect(result.message).toBe(message);
        },
      ),
    );
  });
});
