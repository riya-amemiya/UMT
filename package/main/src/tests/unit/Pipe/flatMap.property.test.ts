import {
  anything,
  array,
  assert,
  func,
  integer,
  oneof,
  property,
} from "fast-check";

import { flatMap } from "@/Pipe/flatMap";
import { pipe } from "@/Tool/pipe";

describe("flatMap properties", () => {
  it("concatenates the results in order", async () => {
    await assert(
      property(
        array(anything()),
        func<[unknown, number], number | number[]>(
          oneof(integer(), array(integer())),
        ),
        (values, function_) => {
          const expected: number[] = [];
          for (const [index, value] of values.entries()) {
            const result = function_(value, index);
            expected.push(...(Array.isArray(result) ? result : [result]));
          }
          expect(
            pipe(
              values,
              flatMap((value, index) => function_(value, index)),
            ),
          ).toEqual(expected);
        },
      ),
    );
  });

  it("flattens only one level", async () => {
    await assert(
      property(array(array(anything())), (values) => {
        expect(
          pipe(
            values,
            flatMap((value) => [value]),
          ),
        ).toEqual(values);
      }),
    );
  });

  it("is associative", async () => {
    await assert(
      property(
        array(integer()),
        func<[number], number[]>(array(integer(), { maxLength: 3 })),
        func<[number], number[]>(array(integer(), { maxLength: 3 })),
        (values, first, second) => {
          expect(
            pipe(
              values,
              flatMap((value) => first(value)),
              flatMap((value) => second(value)),
            ),
          ).toEqual(
            pipe(
              values,
              flatMap((value) =>
                pipe(
                  first(value),
                  flatMap((inner) => second(inner)),
                ),
              ),
            ),
          );
        },
      ),
    );
  });
});
