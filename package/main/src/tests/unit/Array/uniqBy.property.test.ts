import { anything, array, assert, func, integer, property } from "fast-check";

import { uniqBy } from "@/Array/uniqBy";

const keyFunction = func<[unknown], number>(integer({ min: 0, max: 5 }));

describe("uniqBy properties", () => {
  it("keeps exactly the first element of every key in order", async () => {
    await assert(
      property(array(anything()), keyFunction, (values, keyOf) => {
        const keys = values.map((value) => keyOf(value));
        expect(uniqBy(values, (value) => keyOf(value))).toEqual(
          values.filter((_, index) => keys.indexOf(keys[index]) === index),
        );
      }),
    );
  });

  it("changes nothing when it is applied again", async () => {
    await assert(
      property(array(anything()), keyFunction, (values, keyOf) => {
        const result = uniqBy(values, (value) => keyOf(value));
        expect(uniqBy(result, (value) => keyOf(value))).toEqual(result);
      }),
    );
  });

  it("treats NaN keys as equal to each other", async () => {
    await assert(
      property(array(anything()), (values) => {
        expect(uniqBy(values, () => Number.NaN)).toEqual(values.slice(0, 1));
      }),
    );
  });
});
