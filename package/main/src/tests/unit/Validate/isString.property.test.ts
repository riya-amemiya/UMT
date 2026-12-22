import {
  anything,
  array,
  assert,
  bigInt,
  boolean,
  constantFrom,
  double,
  oneof,
  property,
  string,
} from "fast-check";

import { isString } from "@/Validate/isString";

describe("isString properties", () => {
  it("is true for any text and for the printed form of any primitive", async () => {
    await assert(
      property(
        string({ unit: "binary" }),
        oneof(double(), boolean(), bigInt(), constantFrom(null, undefined)),
        (text, value) => {
          expect(isString(text)).toBe(true);
          expect(isString(String(value))).toBe(true);
          expect(isString(value)).toBe(false);
        },
      ),
    );
  });

  it("is false for objects that only convert to a string", async () => {
    await assert(
      property(string(), array(anything()), (text, values) => {
        expect(isString({ toString: () => text })).toBe(false);
        expect(isString([text])).toBe(false);
        expect(isString([...text])).toBe(false);
        expect(isString(values)).toBe(false);
        expect(isString(() => text)).toBe(false);
      }),
    );
  });
});
