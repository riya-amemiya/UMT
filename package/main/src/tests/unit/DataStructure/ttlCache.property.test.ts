import {
  array,
  assert,
  constant,
  constantFrom,
  integer,
  nat,
  oneof,
  option,
  property,
  record,
} from "fast-check";

import { TTLCache } from "@/DataStructure/ttlCache";

type Key = string | number | undefined;
type Value = number | undefined;
interface Entry {
  key: Key;
  value: Value;
  expiresAt: number;
}
type Operation =
  | { type: "set"; key: Key; value: Value; ttl: number | undefined }
  | { type: "get" | "has" | "delete"; key: Key }
  | { type: "advance"; ms: number }
  | { type: "clear" };

const KEYS: Key[] = ["a", "b", "__proto__", 0, Number.NaN, undefined];

const ttlArbitrary = oneof(nat(30), constant(Number.POSITIVE_INFINITY));

const operationArbitrary = oneof(
  {
    arbitrary: record({
      type: constantFrom("set"),
      key: constantFrom(...KEYS),
      value: option(integer(), { nil: undefined }),
      ttl: option(ttlArbitrary, { nil: undefined }),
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
  {
    arbitrary: record({
      type: constantFrom("advance"),
      ms: integer({ min: 1, max: 15 }),
    }),
    weight: 5,
  },
  { arbitrary: record({ type: constantFrom("clear") }), weight: 1 },
);

/** Applies the operation to the cache and to a list of entries in insertion order. */
const applyToBoth = (
  cache: TTLCache<Key, Value>,
  model: Entry[],
  options: { defaultTTL: number; maxSize: number | undefined },
  operation: Operation,
): { actual: unknown; expected: unknown } => {
  if (operation.type === "clear") {
    model.length = 0;
    return { actual: cache.clear(), expected: undefined };
  }
  if (operation.type === "advance") {
    vi.advanceTimersByTime(operation.ms);
    return { actual: undefined, expected: undefined };
  }
  const { key } = operation;
  const index = model.findIndex((entry) => Object.is(entry.key, key));
  if (operation.type === "set") {
    const entry = {
      key,
      value: operation.value,
      expiresAt: Date.now() + (operation.ttl ?? options.defaultTTL),
    };
    if (index >= 0) {
      model[index] = entry;
    } else {
      if (model.length === options.maxSize) {
        model.shift();
      }
      model.push(entry);
    }
    return {
      actual: cache.set(key, operation.value, operation.ttl),
      expected: undefined,
    };
  }
  if (operation.type === "delete") {
    if (index >= 0) {
      model.splice(index, 1);
    }
    return { actual: cache.delete(key), expected: index >= 0 };
  }
  const isLive = index >= 0 && Date.now() < model[index].expiresAt;
  const value = isLive ? model[index].value : undefined;
  if (index >= 0 && !isLive) {
    model.splice(index, 1);
  }
  return operation.type === "get"
    ? { actual: cache.get(key), expected: value }
    : { actual: cache.has(key), expected: isLive };
};

describe("TTLCache properties", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("behaves like a list of entries with deadlines under any sequence of operations", async () => {
    await assert(
      property(
        record({
          defaultTTL: ttlArbitrary,
          maxSize: option(integer({ min: 1, max: 5 }), { nil: undefined }),
        }),
        array(operationArbitrary, { maxLength: 60 }),
        (options, operations) => {
          vi.useFakeTimers();
          const cache = new TTLCache<Key, Value>(options);
          const model: Entry[] = [];
          for (const operation of operations) {
            const { actual, expected } = applyToBoth(
              cache,
              model,
              options,
              operation,
            );
            expect(actual).toBe(expected);
            expect(cache.size).toBe(model.length);
          }
          expect(KEYS.filter((key) => cache.has(key))).toEqual(
            KEYS.filter((key) =>
              model.some(
                (entry) =>
                  Object.is(entry.key, key) && Date.now() < entry.expiresAt,
              ),
            ),
          );
        },
      ),
    );
  });

  it("returns a value strictly before its deadline and never from it on", async () => {
    await assert(
      property(
        integer({ min: 0, max: 10_000 }),
        option(integer({ min: 0, max: 10_000 }), { nil: undefined }),
        integer({ min: 1, max: 20_000 }),
        (defaultTTL, ttl, elapsed) => {
          vi.useFakeTimers();
          const cache = new TTLCache<string, number>({ defaultTTL });
          cache.set("key", 1, ttl);
          vi.advanceTimersByTime(elapsed);
          expect(cache.get("key")).toBe(
            elapsed < (ttl ?? defaultTTL) ? 1 : undefined,
          );
        },
      ),
    );
  });
});
