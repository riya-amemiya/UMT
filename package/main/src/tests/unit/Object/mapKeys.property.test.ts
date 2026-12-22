import {
  anything,
  assert,
  constantFrom,
  dictionary,
  func,
  object as objectArbitrary,
  property,
  string,
} from "fast-check";

import { mapKeys } from "@/Object/mapKeys";

// An own __proto__ key replaces the prototype of the result, as the JSDoc warns.
const key = string().filter((text) => text !== "__proto__");
const dictionaryArbitrary = dictionary(key, anything());

describe("mapKeys properties", () => {
  it("copies the entries when the function returns the key", async () => {
    await assert(
      property(dictionaryArbitrary, (object) => {
        const result = mapKeys(object, (_value, name) => name);
        expect(result).not.toBe(object);
        expect(Object.entries(result)).toEqual(Object.entries(object));
      }),
    );
  });

  it("gives every produced key the value of the last source key that maps to it", async () => {
    await assert(
      property(
        dictionaryArbitrary,
        func<[string], string>(string({ maxLength: 1 })),
        (object, rename) => {
          const result = mapKeys(object, (_value, name) => rename(name));
          const lastValues = new Map(
            Object.entries(object).map(([name, value]) => [
              rename(name),
              value,
            ]),
          );
          expect(new Set(Object.keys(result))).toEqual(
            new Set(lastValues.keys()),
          );
          for (const [name, value] of lastValues) {
            expect(result[name]).toBe(value);
          }
        },
      ),
    );
  });

  it("composes with an injective renaming", async () => {
    await assert(
      property(
        dictionaryArbitrary,
        string(),
        string(),
        (object, head, tail) => {
          expect(
            Object.entries(
              mapKeys(
                mapKeys(object, (_value, name) => `<${name}${tail}`),
                (_value, name) => `<${head}${name}`,
              ),
            ),
          ).toEqual(
            Object.entries(
              mapKeys(object, (_value, name) => `<${head}<${name}${tail}`),
            ),
          );
        },
      ),
    );
  });

  it("calls the function once per entry with the value and the key", async () => {
    await assert(
      property(dictionaryArbitrary, (object) => {
        const calls: [string, unknown][] = [];
        mapKeys(object, (value, name) => {
          calls.push([name, value]);
          return name;
        });
        expect(calls).toEqual(Object.entries(object));
      }),
    );
  });

  it("never changes Object.prototype for unsanitized source and produced keys", async () => {
    const dangerous = constantFrom<string>(
      "__proto__",
      "constructor",
      "prototype",
      "a",
    );
    await assert(
      property(
        objectArbitrary({ key: dangerous }),
        func<[string], string>(dangerous),
        (payload, rename) => {
          const before = Reflect.ownKeys(Object.prototype);
          mapKeys(payload, (_value, name) => rename(name));
          expect(Reflect.ownKeys(Object.prototype)).toEqual(before);
          expect(Object.keys(mapKeys(payload, (_value, name) => name))).toEqual(
            Object.keys(payload).filter((name) => name !== "__proto__"),
          );
        },
      ),
    );
  });
});
