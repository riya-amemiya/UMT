import {
  anything,
  array,
  assert,
  constantFrom,
  integer,
  nat,
  object,
  oneof,
  option,
  property,
  record,
  tuple,
} from "fast-check";

import { memoize } from "@/Function/memoize";

interface Entry {
  key: unknown;
  value: unknown;
  expiresAt: number;
}

const operationArbitrary = oneof(
  record({
    type: constantFrom("call"),
    key: constantFrom<string | number | undefined>(
      "a",
      "b",
      "__proto__",
      0,
      Number.NaN,
      undefined,
    ),
  }),
  record({
    type: constantFrom("advance"),
    ms: integer({ min: 1, max: 15 }),
  }),
);

describe("memoize properties", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("behaves like a bounded list of entries with deadlines for any call timeline", async () => {
    await assert(
      property(
        record({
          maxSize: option(integer({ min: 1, max: 5 }), { nil: undefined }),
          ttl: option(nat(30), { nil: undefined }),
        }),
        array(operationArbitrary, { maxLength: 60 }),
        (options, operations) => {
          vi.useFakeTimers();
          const computed: unknown[] = [];
          const memoized = memoize((key: unknown) => {
            // Every third result is undefined, which is a value like any other.
            const value = computed.length % 3 === 2 ? undefined : { key };
            computed.push(value);
            return value;
          }, options);
          const model: Entry[] = [];
          let expectedCallCount = 0;
          for (const operation of operations) {
            if (operation.type === "advance") {
              vi.advanceTimersByTime(operation.ms);
              continue;
            }
            const { key } = operation;
            const result = memoized(key);
            const index = model.findIndex((entry) => Object.is(entry.key, key));
            if (index >= 0 && Date.now() < model[index].expiresAt) {
              expect(result).toBe(model[index].value);
            } else {
              expectedCallCount += 1;
              if (index >= 0) {
                model.splice(index, 1);
              } else if (model.length === options.maxSize) {
                model.shift();
              }
              expect(result).toBe(computed.at(-1));
              expect(result).toEqual(
                computed.length % 3 === 0 ? undefined : { key },
              );
              model.push({
                key,
                value: result,
                expiresAt:
                  Date.now() + (options.ttl ?? Number.POSITIVE_INFINITY),
              });
            }
            expect(computed).toHaveLength(expectedCallCount);
            expect([...memoized.cache]).toEqual(
              model.map((entry) => [entry.key, entry.value]),
            );
          }
        },
      ),
    );
  });

  it("computes once per key returned by the resolver", async () => {
    await assert(
      property(array(tuple(nat(3), nat(3), anything())), (calls) => {
        const computed: unknown[][] = [];
        const memoized = memoize(
          (...parameters: unknown[]) => {
            computed.push(parameters);
            return parameters;
          },
          { resolver: (a, b) => `${a},${b}` },
        );
        const firstCalls = new Map<string, unknown[]>();
        for (const call of calls) {
          const key = `${call[0]},${call[1]}`;
          firstCalls.set(key, firstCalls.get(key) ?? call);
          expect(memoized(...call)).toEqual(firstCalls.get(key));
        }
        expect(computed).toEqual([...firstCalls.values()]);
        expect([...memoized.cache.keys()]).toEqual([...firstCalls.keys()]);
      }),
    );
  });

  it("forwards the receiver", async () => {
    await assert(
      property(object(), integer(), (receiver, key) => {
        const memoized = memoize(function (this: unknown, _key: number) {
          return this;
        });
        expect(memoized.call(receiver, key)).toBe(receiver);
      }),
    );
  });

  it("computes once per key whatever the function returns", async () => {
    await assert(
      property(anything(), integer({ min: 2, max: 5 }), (result, callCount) => {
        let computeCount = 0;
        const memoized = memoize((_key: string) => {
          computeCount += 1;
          return result;
        });
        for (let call = 0; call < callCount; call++) {
          expect(memoized("key")).toBe(result);
        }
        expect(computeCount).toBe(1);
      }),
      { examples: [[undefined, 2]] },
    );
  });
});
