import {
  anything,
  array,
  assert,
  dictionary,
  oneof,
  property,
  string,
  uint8Array,
} from "fast-check";

import { isArray } from "@/Validate/isArray";

describe("isArray properties", () => {
  it("is true for every array, including ones with holes", async () => {
    await assert(
      property(array(anything()), (value) => {
        expect(isArray(value)).toBe(true);
        expect(isArray(new Array(value.length))).toBe(true);
      }),
    );
  });

  it("is false for array-likes, iterables and typed arrays", async () => {
    await assert(
      property(
        oneof(
          array(anything()).map((values) => ({
            ...values,
            length: values.length,
          })),
          array(anything()).map((values) => new Set(values)),
          array(anything()).map((values) => values.values()),
          dictionary(string(), anything()),
          uint8Array(),
          string(),
        ),
        (value) => {
          expect(isArray(value)).toBe(false);
        },
      ),
    );
  });
});
