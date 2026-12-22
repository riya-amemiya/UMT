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
import { partial } from "@/Validate/object/partial";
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

describe("partial properties", () => {
  it("lets undefined through and keeps every other check", async () => {
    await assert(
      property(entriesArbitrary(), ({ shape, value }) => {
        const failure = Object.keys(shape)
          .filter((key) => value[key] !== undefined)
          .map((key) => shape[key](value[key]))
          .find(({ validate }) => !validate);
        const result = partial(object(shape))(value);
        expect(result.validate).toBe(failure === undefined);
        expect(result.message).toBe(failure?.message ?? "");
      }),
    );
  });

  it("accepts an object from which the undefined properties are removed", async () => {
    await assert(
      property(
        entriesArbitrary().filter(({ shape }) =>
          // A missing key named like an Object.prototype member reads that
          // member instead of undefined.
          Object.keys(shape).every((key) => !(key in Object.prototype)),
        ),
        ({ shape, value }) => {
          const validator = partial(object(shape));
          expect(
            validator(
              Object.fromEntries(
                Object.entries(value).filter(([, item]) => item !== undefined),
              ),
            ).validate,
          ).toBe(validator(value).validate);
          expect(validator({}).validate).toBe(true);
        },
      ),
    );
  });

  it("is idempotent and undone by required", async () => {
    await assert(
      property(entriesArbitrary(), ({ shape }) => {
        const once = partial(object(shape));
        const twice = partial(once);
        const restored = required(once);
        expect(Object.keys(twice.shape)).toEqual(Object.keys(shape));
        for (const key of Object.keys(shape)) {
          expect(twice.shape[key]).toBe(once.shape[key]);
          expect(restored.shape[key]).toBe(shape[key]);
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
            partial(object(shape, "source"), message)(value as never).message,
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
        expect(
          partial(source)(Object.fromEntries([[key, 1]]) as never).validate,
        ).toBe(false);
      }),
      { examples: [["__proto__"]] },
    );
  });
});
