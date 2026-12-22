import {
  anything,
  assert,
  constantFrom,
  dictionary,
  func,
  integer,
  object as objectArbitrary,
  property,
  string,
} from "fast-check";

import { mapValues } from "@/Object/mapValues";

// An own __proto__ key replaces the prototype of the result, as the JSDoc warns.
const key = string().filter((text) => text !== "__proto__");
const dictionaryArbitrary = dictionary(key, anything());

describe("mapValues properties", () => {
  it("copies the entries when the function returns the value", async () => {
    await assert(
      property(dictionaryArbitrary, (object) => {
        const result = mapValues(object, (value) => value);
        expect(result).not.toBe(object);
        expect(Object.entries(result)).toEqual(Object.entries(object));
      }),
    );
  });

  it("applies two functions in a row like their composition", async () => {
    await assert(
      property(
        dictionaryArbitrary,
        func<[unknown], number>(integer()),
        func<[number], string>(string()),
        (object, first, second) => {
          expect(
            Object.entries(
              mapValues(
                mapValues(object, (value) => first(value)),
                (value) => second(value),
              ),
            ),
          ).toEqual(
            Object.entries(mapValues(object, (value) => second(first(value)))),
          );
        },
      ),
    );
  });

  it("calls the function once per entry with the value and the key", async () => {
    await assert(
      property(dictionaryArbitrary, (object) => {
        const calls: [string, unknown][] = [];
        const result = mapValues(object, (value, name) => {
          calls.push([name, value]);
          return name;
        });
        expect(calls).toEqual(Object.entries(object));
        expect(Object.entries(result)).toEqual(
          Object.keys(object).map((name) => [name, name]),
        );
      }),
    );
  });

  it("never changes Object.prototype and never owns a __proto__ key", async () => {
    await assert(
      property(
        objectArbitrary({
          key: constantFrom("__proto__", "constructor", "prototype", "a"),
        }),
        (payload) => {
          const before = Reflect.ownKeys(Object.prototype);
          const result = mapValues(payload, (value) => value);
          expect(Reflect.ownKeys(Object.prototype)).toEqual(before);
          expect(Object.keys(result)).toEqual(
            Object.keys(payload).filter((name) => name !== "__proto__"),
          );
        },
      ),
    );
  });
});
