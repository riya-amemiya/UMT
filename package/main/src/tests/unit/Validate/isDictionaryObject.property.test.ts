import {
  anything,
  array,
  assert,
  bigInt,
  boolean,
  constant,
  dictionary,
  double,
  func,
  oneof,
  property,
  string,
} from "fast-check";

import { isDictionaryObject } from "@/Validate/isDictionaryObject";

describe("isDictionaryObject properties", () => {
  it("is true for every dictionary, with or without a prototype", async () => {
    await assert(
      property(dictionary(string(), anything()), (value) => {
        expect(isDictionaryObject(value)).toBe(true);
        expect(
          isDictionaryObject(Object.assign(Object.create(null), value)),
        ).toBe(true);
      }),
    );
  });

  it("is false for arrays, primitives, null and functions", async () => {
    await assert(
      property(
        oneof(
          array(anything()),
          string(),
          double(),
          boolean(),
          bigInt(),
          constant(null),
          constant(undefined),
          func(anything()),
        ),
        (value) => {
          expect(isDictionaryObject(value)).toBe(false);
        },
      ),
    );
  });
});
