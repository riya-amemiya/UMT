import {
  anything,
  array,
  assert,
  constantFrom,
  oneof,
  property,
} from "fast-check";

import { compact } from "@/Array/compact";

const falsy = constantFrom<unknown>(
  0,
  -0,
  0n,
  "",
  false,
  null,
  undefined,
  Number.NaN,
);

describe("compact properties", () => {
  it("keeps the truthy values in order", async () => {
    await assert(
      property(array(oneof(falsy, anything())), (values) => {
        expect(compact(values)).toEqual(values.filter(Boolean));
      }),
    );
  });

  it("removes everything from an array of falsy values", async () => {
    await assert(
      property(array(falsy), (values) => {
        expect(compact(values)).toEqual([]);
      }),
    );
  });

  it("returns an equal copy when there is nothing to remove", async () => {
    await assert(
      property(array(oneof(falsy, anything())), (values) => {
        const compacted = compact(values);
        expect(compact(compacted)).toEqual(compacted);
        expect(compact(compacted)).not.toBe(compacted);
      }),
    );
  });
});
