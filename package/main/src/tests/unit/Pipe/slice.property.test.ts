import {
  anything,
  array,
  assert,
  integer,
  nat,
  oneof,
  property,
} from "fast-check";

import { slice } from "@/Pipe/slice";
import { pipe } from "@/Tool/pipe";

const values = array(anything());
const index = oneof(integer({ min: -15, max: 15 }), integer());

describe("slice properties", () => {
  it("returns the elements whose index is in the range, negative bounds counting from the end", async () => {
    await assert(
      property(values, index, index, (items, start, end) => {
        const from = start < 0 ? items.length + start : start;
        const to = end < 0 ? items.length + end : end;
        expect(pipe(items, slice(start, end))).toEqual(
          items.filter((_item, position) => position >= from && position < to),
        );
      }),
    );
  });

  it("splits the array in two at any index", async () => {
    await assert(
      property(values, index, (items, position) => {
        expect([
          ...pipe(items, slice(0, position)),
          ...pipe(items, slice(position)),
        ]).toEqual(items);
      }),
    );
  });

  it("returns a new array and leaves the input unchanged", async () => {
    await assert(
      property(values, nat(5), (items, count) => {
        const before = [...items];
        const copy = pipe(items, slice());
        expect(copy).not.toBe(items);
        expect(copy).toEqual(before);
        copy.splice(0, count);
        expect(items).toEqual(before);
      }),
    );
  });
});
