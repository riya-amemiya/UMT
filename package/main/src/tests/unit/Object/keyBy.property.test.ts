import {
  array,
  assert,
  constantFrom,
  dictionary,
  integer,
  property,
  record,
  string,
  tuple,
} from "fast-check";

import { keyBy } from "@/Object/keyBy";

// An item keyed "__proto__" replaces the prototype of the result, as the JSDoc warns.
const id = string({ maxLength: 2 }).filter((key) => key !== "__proto__");
const item = record({ id, rank: integer({ min: -2, max: 2 }) });

describe("keyBy properties", () => {
  it("maps every key to the last item that produces it", async () => {
    await assert(
      property(array(item), (items) => {
        const result = keyBy(items, "id");
        const lastItems = new Map(items.map((value) => [value.id, value]));
        expect(Object.keys(result).toSorted()).toEqual(
          [...lastItems.keys()].toSorted(),
        );
        for (const [key, value] of lastItems) {
          expect(result[key]).toBe(value);
        }
      }),
    );
  });

  it("treats a property name like a function that reads the property", async () => {
    await assert(
      property(array(item), (items) => {
        expect(Object.entries(keyBy(items, "rank"))).toEqual(
          Object.entries(keyBy(items, (value) => value.rank)),
        );
      }),
    );
  });

  it("indexes the values of an object like an array of them", async () => {
    await assert(
      property(dictionary(string(), item), (collection) => {
        expect(Object.entries(keyBy(collection, "id"))).toEqual(
          Object.entries(keyBy(Object.values(collection), "id")),
        );
      }),
    );
  });

  it("uses the values as keys when no iteratee is given", async () => {
    await assert(
      property(array(id), (keys) => {
        const result = keyBy(keys);
        expect(new Set(Object.keys(result))).toEqual(new Set(keys));
        for (const key of keys) {
          expect(result[key]).toBe(key);
        }
      }),
    );
  });

  it("never changes Object.prototype for unsanitized keys", async () => {
    await assert(
      property(
        array(
          record(
            {
              id: constantFrom("__proto__", "constructor", "prototype", "a"),
              polluted: integer(),
            },
            { noNullPrototype: true },
          ),
        ),
        (items) => {
          const before = Reflect.ownKeys(Object.prototype);
          const result = keyBy(items, "id");
          expect(Reflect.ownKeys(Object.prototype)).toEqual(before);
          expect(Object.hasOwn(result, "__proto__")).toBe(false);
        },
      ),
    );
  });

  it("reads a tuple element at a non-zero index", async () => {
    await assert(
      property(array(tuple(integer(), id)), (pairs) => {
        expect(new Set(Object.keys(keyBy(pairs, 1)))).toEqual(
          new Set(pairs.map(([, key]) => key)),
        );
      }),
    );
  });

  // Returns { "x,1": ["x", 1] } for [["x", 1]] and 0. The falsy index is handled
  // as if no iteratee was given.
  it.fails("reads a tuple element at index 0", async () => {
    await assert(
      property(array(tuple(id, integer())), (pairs) => {
        expect(new Set(Object.keys(keyBy(pairs, 0)))).toEqual(
          new Set(pairs.map(([key]) => key)),
        );
      }),
      { examples: [[[["x", 1]]]] },
    );
  });

  // Returns { "[object Object]": { "": "x" } } for [{ "": "x" }] and "". The falsy
  // name is handled as if no iteratee was given.
  it.fails("reads a property whose name is the empty string", async () => {
    await assert(
      property(array(id), (keys) => {
        expect(
          new Set(
            Object.keys(
              keyBy(
                keys.map((key) => ({ "": key })),
                "",
              ),
            ),
          ),
        ).toEqual(new Set(keys));
      }),
      { examples: [[["x"]]] },
    );
  });
});
