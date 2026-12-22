import {
  anything,
  array,
  assert,
  boolean,
  func,
  integer,
  property,
} from "fast-check";

import { find } from "@/Pipe/find";
import { pipe } from "@/Tool/pipe";

describe("find properties", () => {
  it("returns the element at the first index that matches", async () => {
    await assert(
      property(
        array(anything()),
        func<[unknown, number], boolean>(boolean()),
        (values, predicate) => {
          const matching = [...values.keys()].filter((index) =>
            predicate(values[index], index),
          );
          expect(pipe(values, find(predicate))).toBe(values[matching[0]]);
        },
      ),
    );
  });

  it("stops at the first match", async () => {
    await assert(
      property(array(integer()), integer(), (values, target) => {
        const visited: number[] = [];
        pipe(
          [...values, target, ...values],
          find((value) => {
            visited.push(value);
            return value === target;
          }),
        );
        expect(visited.indexOf(target)).toBe(visited.length - 1);
      }),
    );
  });

  it("returns undefined when nothing matches", async () => {
    await assert(
      property(array(anything()), (values) => {
        expect(
          pipe(
            values,
            find(() => false),
          ),
        ).toBeUndefined();
      }),
    );
  });
});
