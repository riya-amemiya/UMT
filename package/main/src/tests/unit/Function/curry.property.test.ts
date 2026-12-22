import { anything, array, assert, object, property, string } from "fast-check";

import { curry } from "@/Function/curry";

type Variadic = (...arguments_: unknown[]) => unknown;

const withArity = (function_: Variadic, arity: number): Variadic =>
  Object.defineProperty(function_, "length", { value: arity });

describe("curry properties", () => {
  it("receives all arguments in order however they are split into calls", async () => {
    await assert(
      property(
        array(array(anything(), { maxLength: 3 }), { maxLength: 4 }),
        array(anything(), { minLength: 1, maxLength: 3 }),
        (partialCalls, lastCall) => {
          const allArguments = [...partialCalls, lastCall].flat();
          const invocations: unknown[][] = [];
          let curried = curry(
            withArity(
              (...parameters) => invocations.push(parameters),
              allArguments.length,
            ),
          ) as Variadic;
          for (const parameters of partialCalls) {
            curried = curried(...parameters) as Variadic;
            expect(invocations).toEqual([]);
          }
          expect(curried(...lastCall)).toBe(1);
          expect(invocations).toEqual([allArguments]);
        },
      ),
    );
  });

  it("gives the same result as the original for every way to split three arguments", async () => {
    await assert(
      property(string(), string(), string(), (a, b, c) => {
        const join = (x: string, y: string, z: string): string =>
          JSON.stringify([x, y, z]);
        const curried = curry(join);
        expect([
          curried(a)(b)(c),
          curried(a)(b, c),
          curried(a, b)(c),
          curried(a, b, c),
        ]).toEqual(new Array(4).fill(join(a, b, c)));
      }),
    );
  });

  it("lets a partial application be reused without sharing arguments", async () => {
    await assert(
      property(
        array(anything(), { minLength: 1, maxLength: 3 }),
        array(anything(), { minLength: 1 }),
        (prefix, lastArguments) => {
          const partial = (
            curry(
              withArity((...parameters) => parameters, prefix.length + 1),
            ) as Variadic
          )(...prefix) as Variadic;
          expect(lastArguments.map((argument) => partial(argument))).toEqual(
            lastArguments.map((argument) => [...prefix, argument]),
          );
        },
      ),
    );
  });

  it("forwards the receiver of the completing call", async () => {
    await assert(
      property(object(), object(), (first, last) => {
        const curried = curry(
          withArity(function (this: unknown) {
            return this;
          }, 2),
        ) as Variadic;
        expect(curried.call(first, 1, 2)).toBe(first);
        expect((curried.call(first, 1) as Variadic).call(last, 2)).toBe(last);
      }),
    );
  });

  it("calls a function without parameters immediately", async () => {
    await assert(
      property(anything(), (result) => {
        expect(curry(() => result)()).toBe(result);
      }),
    );
  });
});
