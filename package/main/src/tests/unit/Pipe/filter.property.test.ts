import {
  anything,
  array,
  assert,
  boolean,
  func,
  integer,
  property,
} from "fast-check";

import { filter } from "@/Pipe/filter";
import { pipe } from "@/Tool/pipe";

describe("filter properties", () => {
  it("keeps the matching elements in order", async () => {
    await assert(
      property(
        array(anything()),
        func<[unknown, number], boolean>(boolean()),
        (values, predicate) => {
          const expected: unknown[] = [];
          for (const [index, value] of values.entries()) {
            if (predicate(value, index)) {
              expected.push(value);
            }
          }
          expect(pipe(values, filter(predicate))).toEqual(expected);
        },
      ),
    );
  });

  it("applies two filters like one filter with both predicates", async () => {
    await assert(
      property(
        array(integer()),
        func<[number], boolean>(boolean()),
        func<[number], boolean>(boolean()),
        (values, first, second) => {
          expect(
            pipe(
              values,
              filter((value) => first(value)),
              filter((value) => second(value)),
            ),
          ).toEqual(
            pipe(
              values,
              filter((value) => first(value) && second(value)),
            ),
          );
        },
      ),
    );
  });

  it("does not change the input", async () => {
    await assert(
      property(array(integer()), boolean(), (values, result) => {
        const before = [...values];
        const kept = pipe(
          values,
          filter(() => result),
        );
        expect(kept).toEqual(result ? before : []);
        expect(kept).not.toBe(values);
        expect(values).toEqual(before);
      }),
    );
  });
});
