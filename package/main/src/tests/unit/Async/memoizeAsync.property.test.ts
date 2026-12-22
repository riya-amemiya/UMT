import {
  anything,
  array,
  assert,
  boolean,
  constantFrom,
  integer,
  nat,
  object,
  option,
  property,
  record,
  tuple,
} from "fast-check";

import { memoizeAsync } from "@/Async/memoizeAsync";

const keyArbitrary = constantFrom<string | number | undefined>(
  "a",
  "b",
  "__proto__",
  0,
  Number.NaN,
  undefined,
);

describe("memoizeAsync properties", () => {
  it("shares one promise per key between concurrent calls and caches its value", async () => {
    await assert(
      property(
        array(keyArbitrary),
        array(anything(), { minLength: 6, maxLength: 6 }),
        async (keys, values) => {
          const invoked: unknown[] = [];
          const memoized = memoizeAsync((key: unknown) => {
            invoked.push(key);
            return Promise.resolve(values[invoked.length - 1]);
          });
          const promises = keys.map((key) => memoized(key));
          const distinctKeys = [...new Set(keys)];
          expect(invoked).toEqual(distinctKeys);
          expect(new Set(promises).size).toBe(distinctKeys.length);
          expect(memoized.cache.size).toBe(0);

          const expected = new Map(
            distinctKeys.map((key, index) => [key, values[index]]),
          );
          expect(await Promise.all(promises)).toEqual(
            keys.map((key) => expected.get(key)),
          );
          expect([...memoized.cache]).toEqual([...expected]);
          expect(await Promise.all(keys.map((key) => memoized(key)))).toEqual(
            keys.map((key) => expected.get(key)),
          );
          expect(invoked).toHaveLength(distinctKeys.length);
        },
      ),
    );
  });

  it("evicts the oldest value and never caches a rejection in successive calls", async () => {
    await assert(
      property(
        array(record({ key: keyArbitrary, rejects: boolean() }), {
          maxLength: 40,
        }),
        option(integer({ min: 1, max: 5 }), { nil: undefined }),
        async (calls, maxSize) => {
          let invocationCount = 0;
          const memoized = memoizeAsync(
            (_key: unknown, rejects: boolean) => {
              invocationCount += 1;
              return rejects
                ? Promise.reject(new Error(`failed ${invocationCount}`))
                : Promise.resolve(invocationCount);
            },
            { maxSize },
          );
          const model: [unknown, number][] = [];
          let expectedCount = 0;
          let previousCalls = Promise.resolve();
          for (const { key, rejects } of calls) {
            previousCalls = previousCalls.then(async () => {
              const [result] = await Promise.allSettled([
                memoized(key, rejects),
              ]);
              const cached = model.find((entry) => Object.is(entry[0], key));
              if (cached) {
                expect(result).toEqual({
                  status: "fulfilled",
                  value: cached[1],
                });
              } else {
                expectedCount += 1;
                expect(result).toEqual(
                  rejects
                    ? {
                        status: "rejected",
                        reason: new Error(`failed ${expectedCount}`),
                      }
                    : { status: "fulfilled", value: expectedCount },
                );
                if (!rejects) {
                  if (model.length === maxSize) {
                    model.shift();
                  }
                  model.push([key, expectedCount]);
                }
              }
              expect(invocationCount).toBe(expectedCount);
              expect([...memoized.cache]).toEqual(model);
            });
          }
          await previousCalls;
        },
      ),
    );
  });

  it("invokes once per key returned by the resolver", async () => {
    await assert(
      property(array(tuple(nat(3), nat(3), anything())), async (calls) => {
        const invoked: unknown[][] = [];
        const memoized = memoizeAsync(
          (...parameters: [number, number, unknown]) => {
            invoked.push(parameters);
            return Promise.resolve(parameters);
          },
          { resolver: (a, b) => `${a},${b}` },
        );
        const results = await Promise.all(
          calls.map((parameters) => memoized(...parameters)),
        );
        const firstCalls = calls.map(([a, b]) =>
          calls.find((other) => other[0] === a && other[1] === b),
        );
        expect(results).toEqual(firstCalls);
        expect(invoked).toEqual([...new Set(firstCalls)]);
        expect([...memoized.cache.values()]).toEqual(invoked);
      }),
    );
  });

  it("forwards the receiver and turns a synchronous throw into a rejection", async () => {
    await assert(
      property(object(), boolean(), async (receiver, throws) => {
        const memoized = memoizeAsync(function (
          this: unknown,
          _key: string,
        ): Promise<unknown> {
          if (throws) {
            throw new Error("thrown");
          }
          return Promise.resolve([this]);
        });
        await expect(
          Promise.allSettled([memoized.call(receiver, "key")]),
        ).resolves.toEqual([
          throws
            ? { status: "rejected", reason: new Error("thrown") }
            : { status: "fulfilled", value: [receiver] },
        ]);
        expect(memoized.cache.has("key")).toBe(!throws);
      }),
    );
  });
});
