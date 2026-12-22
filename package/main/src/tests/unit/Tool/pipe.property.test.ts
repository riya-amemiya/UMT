import {
  anything,
  array,
  assert,
  func,
  integer,
  property,
  string,
} from "fast-check";

import { Pipe, pipe } from "@/Tool/pipe";

const transformerArbitrary = func<[unknown], unknown>(anything());

const applyAll = pipe as (
  value: unknown,
  ...functions: ((input: unknown) => unknown)[]
) => unknown;

const evenArbitrary = integer({ min: -1_000_000, max: 1_000_000 }).map(
  (value) => value * 2,
);

const isEven = (value: number): value is number => value % 2 === 0;

describe("pipe properties", () => {
  it("wraps the value untouched when no function is given", async () => {
    await assert(
      property(anything(), (value) => {
        expect(pipe(value)).toBeInstanceOf(Pipe);
        expect(pipe(value).end()).toBe(value);
      }),
    );
  });

  it("applies the functions from first to last", async () => {
    await assert(
      property(
        anything(),
        array(transformerArbitrary, { minLength: 1, maxLength: 25 }),
        (value, functions) => {
          let expected = value;
          for (const function_ of functions) {
            expected = function_(expected);
          }
          expect(applyAll(value, ...functions)).toBe(expected);
        },
      ),
    );
  });

  it("can be split at any point", async () => {
    await assert(
      property(
        anything(),
        array(transformerArbitrary, { minLength: 1 }),
        array(transformerArbitrary, { minLength: 1 }),
        (value, first, second) => {
          expect(applyAll(value, ...first, ...second)).toBe(
            applyAll(applyAll(value, ...first), ...second),
          );
        },
      ),
    );
  });

  it("maps in Pipe like the data-first form and leaves the original unchanged", async () => {
    await assert(
      property(
        anything(),
        transformerArbitrary,
        transformerArbitrary,
        (value, first, second) => {
          const original = new Pipe(value);
          expect(original.map(first).map(second).end()).toBe(
            pipe(value, first, second),
          );
          expect(original.end()).toBe(value);
        },
      ),
    );
  });

  it("transforms in Pipe.when only if the predicate holds", async () => {
    await assert(
      property(
        integer(),
        func<[number], string>(string()),
        (value, transformer) => {
          expect(new Pipe(value).when(isEven, transformer).end()).toBe(
            value % 2 === 0 ? transformer(value) : value,
          );
        },
      ),
    );
  });

  it("passes the value to Pipe.tap once and returns the same instance", async () => {
    await assert(
      property(anything(), anything(), (value, ignored) => {
        const received: unknown[] = [];
        const original = new Pipe(value);
        expect(
          original.tap((input) => {
            received.push(input);
            return ignored;
          }),
        ).toBe(original);
        expect(received).toHaveLength(1);
        expect(received[0]).toBe(value);
        expect(original.end()).toBe(value);
      }),
    );
  });

  it("keeps a value that satisfies the predicate in every Pipe filter method", async () => {
    await assert(
      property(evenArbitrary, integer(), (value, defaultValue) => {
        const original = new Pipe(value);
        expect(original.filterStrict(isEven).end()).toBe(value);
        expect(original.filterWithDefault(isEven, defaultValue).end()).toBe(
          value,
        );
        expect(original.filterResult(isEven).end()).toEqual({
          type: "success",
          value,
        });
      }),
    );
  });

  it("rejects any other value in the way each Pipe filter method documents", async () => {
    await assert(
      property(
        evenArbitrary.map((value) => value + 1),
        integer(),
        (value, defaultValue) => {
          const original = new Pipe(value);
          const error = new Error("Value did not match filter predicate");
          expect(() => original.filterStrict(isEven)).toThrow(error);
          expect(original.filterWithDefault(isEven, defaultValue).end()).toBe(
            defaultValue,
          );
          expect(original.filterResult(isEven).end()).toEqual({
            type: "error",
            error,
          });
        },
      ),
    );
  });
});
