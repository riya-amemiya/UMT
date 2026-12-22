import {
  assert,
  boolean,
  constant,
  constantFrom,
  dictionary,
  integer,
  oneof,
  property,
  record,
  string,
} from "fast-check";

import { never } from "@/Validate/never";
import { object } from "@/Validate/object/core";
import { optional } from "@/Validate/object/optional";
import { required } from "@/Validate/object/required";

const typeNames = ["string", "number", "boolean"];

const typeValidator = (type: string) => (value: unknown) => ({
  validate: typeof value === type,
  message: typeof value === type ? "" : `not a ${type}`,
  type: value,
});

const entriesArbitrary = () =>
  dictionary(
    string().filter((key) => key !== "__proto__"),
    record({
      type: constantFrom(...typeNames),
      value: oneof(string(), integer(), boolean(), constant(undefined)),
    }),
  ).map((entries) => ({
    shape: Object.fromEntries(
      Object.entries(entries).map(([key, { type }]) => [
        key,
        typeValidator(type),
      ]),
    ),
    value: Object.fromEntries(
      Object.entries(entries).map(([key, { value }]) => [key, value]),
    ),
  }));

describe("required properties", () => {
  it("validates like the shape without its optional wrappers", async () => {
    await assert(
      property(entriesArbitrary(), boolean(), ({ shape, value }, isOdd) => {
        const mixed = Object.fromEntries(
          Object.entries(shape).map(([key, validator], index) => [
            key,
            (index % 2 === 1) === isOdd ? optional(validator) : validator,
          ]),
        );
        const actual = required(object(mixed))(value);
        const expected = object(shape)(value);
        expect(actual.validate).toBe(expected.validate);
        expect(actual.message).toBe(expected.message);
      }),
    );
  });

  it("changes nothing when no property is optional", async () => {
    await assert(
      property(entriesArbitrary(), ({ shape }) => {
        const validator = required(object(shape));
        expect(Object.keys(validator.shape)).toEqual(Object.keys(shape));
        for (const key of Object.keys(shape)) {
          expect(validator.shape[key]).toBe(shape[key]);
        }
      }),
    );
  });

  it("reports its own message for values that are not objects", async () => {
    await assert(
      property(
        entriesArbitrary(),
        oneof(string(), integer(), constant(null)),
        string(),
        ({ shape }, value, message) => {
          expect(
            required(object(shape, "source"), message)(value as never).message,
          ).toBe(message);
        },
      ),
    );
  });

  // The new shape is filled by plain assignment, so an own "__proto__" key sets
  // its prototype instead and the validator of that key is lost.
  it.fails("keeps a validator whose key is __proto__", async () => {
    await assert(
      property(string(), (key) => {
        const source = object({ [key]: never("forbidden") });
        expect(required(source)({} as never).validate).toBe(false);
      }),
      { examples: [["__proto__"]] },
    );
  });
});
