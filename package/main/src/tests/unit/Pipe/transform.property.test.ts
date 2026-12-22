import {
  anything,
  array,
  assert,
  func,
  integer,
  property,
  string,
} from "fast-check";

import { transform } from "@/Pipe/transform";
import { pipe } from "@/Tool/pipe";

describe("transform properties", () => {
  it("applies the function to the element at every index", async () => {
    await assert(
      property(
        array(anything()),
        func<[unknown], number>(integer()),
        (values, function_) => {
          const result = pipe(
            values,
            transform((value) => function_(value)),
          );
          expect(result).toHaveLength(values.length);
          for (const [index, value] of values.entries()) {
            expect(result[index]).toBe(function_(value));
          }
        },
      ),
    );
  });

  it("applies the function once to a value that is not an array", async () => {
    await assert(
      property(
        anything().filter((value) => !Array.isArray(value)),
        anything(),
        (value, result) => {
          const received: unknown[] = [];
          expect(
            pipe(
              value,
              transform((input) => {
                received.push(input);
                return result;
              }),
            ),
          ).toBe(result);
          expect(received).toHaveLength(1);
          expect(received[0]).toBe(value);
        },
      ),
    );
  });

  it("applies two functions in a row like their composition", async () => {
    await assert(
      property(
        array(integer()),
        func<[number], string>(string()),
        func<[string], number>(integer()),
        (values, first, second) => {
          expect(
            pipe(
              values,
              transform((value) => first(value)),
              transform((value) => second(value)),
            ),
          ).toEqual(
            pipe(
              values,
              transform((value) => second(first(value))),
            ),
          );
        },
      ),
    );
  });

  it("passes nested arrays as elements and does not change the input", async () => {
    await assert(
      property(array(array(integer())), (values) => {
        const before = structuredClone(values);
        const result = pipe(
          values,
          transform((value) => value),
        );
        expect(result).not.toBe(values);
        expect(result).toEqual(before);
        expect(values).toEqual(before);
      }),
    );
  });
});
