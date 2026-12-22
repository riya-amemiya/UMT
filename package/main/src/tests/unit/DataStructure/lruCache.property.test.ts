import {
  array,
  assert,
  constantFrom,
  integer,
  oneof,
  option,
  property,
  record,
} from "fast-check";

import { LRUCache } from "@/DataStructure/lruCache";

type Key = string | number | undefined;
type Value = number | undefined;
type Operation =
  | { type: "set"; key: Key; value: Value }
  | { type: "get" | "has" | "delete"; key: Key }
  | { type: "clear" };

const KEYS: Key[] = ["a", "b", "__proto__", 0, Number.NaN, undefined];

const operationArbitrary = oneof(
  {
    arbitrary: record({
      type: constantFrom("set"),
      key: constantFrom(...KEYS),
      value: option(integer(), { nil: undefined }),
    }),
    weight: 10,
  },
  {
    arbitrary: record({
      type: constantFrom("get", "has", "delete"),
      key: constantFrom(...KEYS),
    }),
    weight: 10,
  },
  { arbitrary: record({ type: constantFrom("clear") }), weight: 1 },
);

/** Applies the operation to the cache and to a list ordered from least to most recently used. */
const applyToBoth = (
  cache: LRUCache<Key, Value>,
  model: { key: Key; value: Value }[],
  capacity: number,
  operation: Operation,
): { actual: unknown; expected: unknown } => {
  if (operation.type === "clear") {
    model.length = 0;
    return { actual: cache.clear(), expected: undefined };
  }
  const { key } = operation;
  const index = model.findIndex((entry) => Object.is(entry.key, key));
  if (operation.type === "set") {
    if (index >= 0) {
      model.splice(index, 1);
    } else if (model.length === capacity) {
      model.shift();
    }
    model.push({ key, value: operation.value });
    return { actual: cache.set(key, operation.value), expected: undefined };
  }
  if (operation.type === "has") {
    return { actual: cache.has(key), expected: index >= 0 };
  }
  const removed = index >= 0 ? model.splice(index, 1) : [];
  if (operation.type === "delete") {
    return { actual: cache.delete(key), expected: removed.length === 1 };
  }
  model.push(...removed);
  return { actual: cache.get(key), expected: removed[0]?.value };
};

describe("LRUCache properties", () => {
  it("behaves like a list ordered by recency under any sequence of operations", async () => {
    await assert(
      property(
        integer({ min: 1, max: 5 }),
        array(operationArbitrary, { maxLength: 60 }),
        (capacity, operations) => {
          const cache = new LRUCache<Key, Value>(capacity);
          const model: { key: Key; value: Value }[] = [];
          for (const operation of operations) {
            const { actual, expected } = applyToBoth(
              cache,
              model,
              capacity,
              operation,
            );
            expect(actual).toBe(expected);
            expect(cache.size).toBe(model.length);
            expect(KEYS.filter((key) => cache.has(key))).toEqual(
              KEYS.filter((key) =>
                model.some((entry) => Object.is(entry.key, key)),
              ),
            );
          }
        },
      ),
    );
  });

  it("keeps exactly the most recently set distinct keys", async () => {
    await assert(
      property(
        integer({ min: 1, max: 10 }),
        array(integer({ min: 0, max: 20 }), { maxLength: 60 }),
        (capacity, keys) => {
          const cache = new LRUCache<number, number>(capacity);
          for (const [index, key] of keys.entries()) {
            cache.set(key, index);
          }
          const kept = [...new Set(keys.toReversed())].slice(0, capacity);
          expect(cache.size).toBe(kept.length);
          for (const key of new Set(keys)) {
            expect(cache.get(key)).toBe(
              kept.includes(key) ? keys.lastIndexOf(key) : undefined,
            );
          }
        },
      ),
    );
  });
});
