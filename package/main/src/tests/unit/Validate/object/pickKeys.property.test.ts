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

describe("pickKeys properties", () => {
  it("checks the picked keys and no others", async () => {
    await assert(
      property(selectionArbitrary(), ({ shape, value, keys }) => {
        const validator = pickKeys(object(shape), keys);
        const picked = Object.keys(validator.shape);
        const messages = picked
          .map((key) => shape[key](value[key]).message)
          .filter((message) => message !== "");
        expect(new Set(picked)).toEqual(new Set(keys));
        expect(validator(value).validate).toBe(messages.length === 0);
        expect(validator(value).message).toBe(messages[0] ?? "");
      }),
    );
  });

  it("partitions the shape together with omitKeys", async () => {
    await assert(
      property(selectionArbitrary(), ({ shape, value, keys }) => {
        const source = object(shape);
        const picked = pickKeys(source, keys);
        const omitted = omitKeys(source, keys);
        expect(picked(value).validate && omitted(value).validate).toBe(
          source(value).validate,
        );
        expect(
          [
            ...Object.keys(picked.shape),
            ...Object.keys(omitted.shape),
          ].toSorted(),
        ).toEqual(Object.keys(shape).toSorted());
      }),
    );
  });

  it("keeps only the last of two selections", async () => {
    await assert(
      property(selectionArbitrary(), ({ shape, value, keys }) => {
        const source = object(shape);
        expect(
          pickKeys(pickKeys(source, Object.keys(shape)), keys)(value),
        ).toEqual(pickKeys(source, keys)(value));
      }),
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
            pickKeys(object(shape, "source"), keys, message)(value as never)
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
        expect(pickKeys(source, [key])({} as never).validate).toBe(false);
      }),
      { examples: [["__proto__"]] },
    );
  });
});
