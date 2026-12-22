import {
  anything,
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

import { object } from "@/Validate/object/core";

const typeNames = ["string", "number", "boolean"];

const typeValidator = (type: string) => (value: unknown) => ({
  validate: typeof value === type,
  message: typeof value === type ? "" : `not a ${type}`,
  type: value,
});

const entriesArbitrary = () =>
  dictionary(
    string(),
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

describe("object properties", () => {
  it("accepts an object exactly when every property is accepted", async () => {
    await assert(
      property(entriesArbitrary(), string(), ({ shape, value }, message) => {
        const result = object(shape, message)(value);
        const failure = Object.keys(shape)
          .map((key) => shape[key](value[key]))
          .find(({ validate }) => !validate);
        expect(result.validate).toBe(failure === undefined);
        expect(result.message).toBe(failure?.message ?? "");
        expect(result.type).toBe(value);
      }),
      {
        examples: [
          [
            {
              shape: Object.fromEntries([
                ["__proto__", typeValidator("string")],
              ]),
              value: Object.fromEntries([["__proto__", 1]]),
            },
            "",
          ],
        ],
      },
    );
  });

  it("ignores properties that are not part of the shape", async () => {
    await assert(
      property(
        entriesArbitrary(),
        dictionary(string(), anything()),
        ({ shape, value }, extra) => {
          expect(
            object(shape)(
              Object.fromEntries([
                ...Object.entries(extra).filter(
                  ([key]) => !Object.hasOwn(shape, key),
                ),
                ...Object.entries(value),
              ]),
            ).validate,
          ).toBe(object(shape)(value).validate);
        },
      ),
    );
  });

  it("rejects arrays, primitives and null before looking at the shape", async () => {
    await assert(
      property(
        entriesArbitrary(),
        anything().filter(
          (value) =>
            typeof value !== "object" || value === null || Array.isArray(value),
        ),
        string(),
        ({ shape }, value, message) => {
          for (const validator of [
            object(shape, message),
            object(undefined, message),
          ]) {
            const result = validator(value as never);
            expect(result.validate).toBe(false);
            expect(result.message).toBe(message);
          }
        },
      ),
    );
  });

  it("exposes the shape and accepts every object without one", async () => {
    await assert(
      property(
        entriesArbitrary(),
        dictionary(string(), anything()),
        ({ shape }, value) => {
          expect(object(shape).shape).toBe(shape);
          expect(object()(value).validate).toBe(true);
        },
      ),
    );
  });
});
