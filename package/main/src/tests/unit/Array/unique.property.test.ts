import {
  anything,
  array,
  assert,
  constantFrom,
  integer,
  oneof,
  property,
} from "fast-check";

import { unique } from "@/Array/unique";

const values = array(
  oneof(
    integer({ min: 0, max: 5 }),
    constantFrom<unknown>(Number.NaN, null, undefined, "", "0", false),
    anything(),
  ),
);

describe("unique properties", () => {
  it("keeps the first occurrence of every value in order", async () => {
    await assert(
      property(values, (items) => {
        expect(unique(items)).toEqual(
          items.filter((item, index) => !items.slice(0, index).includes(item)),
        );
      }),
    );
  });

  it("is unaffected by appending the array to itself", async () => {
    await assert(
      property(values, (items) => {
        expect(unique([...items, ...items])).toEqual(unique(items));
      }),
    );
  });

  it("returns a copy and leaves the input untouched", async () => {
    await assert(
      property(values, (items) => {
        const snapshot = items.slice();
        expect(unique(items)).not.toBe(items);
        expect(items).toEqual(snapshot);
      }),
    );
  });
});
