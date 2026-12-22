import {
  anything,
  array,
  assert,
  func,
  integer,
  property,
  string,
} from "fast-check";

import { fold } from "@/Pipe/fold";
import { pipe } from "@/Tool/pipe";

describe("fold properties", () => {
  it("visits every element once from left to right with its index", async () => {
    await assert(
      property(array(anything()), (values) => {
        expect(
          pipe(
            values,
            fold<unknown, [number, unknown][]>(
              (pairs, value, index) => [...pairs, [index, value]],
              [],
            ),
          ),
        ).toEqual([...values.entries()]);
      }),
    );
  });

  it("matches Array.prototype.reduce", async () => {
    await assert(
      property(
        array(integer()),
        string(),
        func<[string, number, number], string>(string()),
        (values, initial, reducer) => {
          expect(pipe(values, fold(reducer, initial))).toBe(
            values.reduce(
              (accumulator, value, index) => reducer(accumulator, value, index),
              initial,
            ),
          );
        },
      ),
    );
  });

  it("continues from the result of folding the first part", async () => {
    await assert(
      property(
        array(string()),
        array(string()),
        string(),
        (left, right, initial) => {
          const append = (text: string, value: string): string =>
            `${text}|${value}`;
          expect(pipe([...left, ...right], fold(append, initial))).toBe(
            pipe(right, fold(append, pipe(left, fold(append, initial)))),
          );
        },
      ),
    );
  });

  it("returns the initial value for an empty array", async () => {
    await assert(
      property(anything(), (initial) => {
        const reducer = vi.fn();
        expect(pipe([], fold(reducer, initial))).toBe(initial);
        expect(reducer).not.toHaveBeenCalled();
      }),
    );
  });
});
