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
  subarray,
} from "fast-check";

import { never } from "@/Validate/never";
import { object } from "@/Validate/object/core";
import { omitKeys } from "@/Validate/object/omitKeys";
import { pickKeys } from "@/Validate/object/pickKeys";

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

const selectionArbitrary = () =>
  entriesArbitrary().chain(({ shape, value }) =>
    subarray(Object.keys(shape)).map((keys) => ({ shape, value, keys })),
  );

describe("omitKeys properties", () => {
  it("stops checking the omitted keys and keeps the rest in order", async () => {
    await assert(
      property(selectionArbitrary(), ({ shape, value, keys }) => {
        const validator = omitKeys(object(shape), keys);
        const remaining = Object.keys(shape).filter(
          (key) => !keys.includes(key),
        );
        const messages = remaining
          .map((key) => shape[key](value[key]).message)
          .filter((message) => message !== "");
        expect(Object.keys(validator.shape)).toEqual(remaining);
        expect(validator(value).validate).toBe(messages.length === 0);
        expect(validator(value).message).toBe(messages[0] ?? "");
      }),
    );
  });

  it("equals picking the complement", async () => {
    await assert(
      property(selectionArbitrary(), ({ shape, value, keys }) => {
        const source = object(shape);
        const complement = Object.keys(shape).filter(
          (key) => !keys.includes(key),
        );
        const actual = omitKeys(source, keys)(value);
        const expected = pickKeys(source, complement)(value);
        expect(actual.validate).toBe(expected.validate);
        expect(actual.message).toBe(expected.message);
      }),
    );
  });

  it("omits two groups of keys one after the other or at once", async () => {
    await assert(
      property(
        selectionArbitrary(),
        integer({ min: 0, max: 10 }),
        ({ shape, value, keys }, index) => {
          const source = object(shape);
          const stepwise = omitKeys(
            omitKeys(source, keys.slice(0, index)),
            keys.slice(index) as never[],
          );
          expect(Object.keys(stepwise.shape)).toEqual(
            Object.keys(omitKeys(source, keys).shape),
          );
          expect(stepwise(value).validate).toBe(
            omitKeys(source, keys)(value).validate,
          );
        },
      ),
    );
  });

  it("reports its own message for values that are not objects", async () => {
    await assert(
      property(
        selectionArbitrary(),
        oneof(string(), integer(), constant(null)),
        string(),
        ({ shape, keys }, value, message) => {
          expect(
            omitKeys(object(shape, "source"), keys, message)(value as never)
              .message,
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
        expect(omitKeys(source, [])({} as never).validate).toBe(false);
      }),
      { examples: [["__proto__"]] },
    );
  });
});
