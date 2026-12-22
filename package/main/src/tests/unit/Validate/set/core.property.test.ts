import {
  anything,
  array,
  assert,
  integer,
  oneof,
  property,
  set,
  string,
} from "fast-check";

import { arrayOf } from "@/Validate/array/arrayOf";
import { number } from "@/Validate/number";
import { setOf } from "@/Validate/set";

describe("setOf properties", () => {
  it("accepts every Set when no item validator is given", async () => {
    await assert(
      property(set(anything()), (value) => {
        const result = setOf()(value);
        expect(result.validate).toBe(true);
        expect(result.message).toBe("");
        expect(result.type).toBe(value);
      }),
    );
  });

  it("treats a Set like the array of its items", async () => {
    await assert(
      property(set(oneof(integer(), integer(), string())), (value) => {
        const item = number(
          [{ type: "number", validate: (n) => n >= 0, message: "negative" }],
          "not a number",
        );
        const actual = setOf(item)(value as Set<number>);
        const expected = arrayOf(item)([...value] as number[]);
        expect(actual.validate).toBe(expected.validate);
        expect(actual.message).toBe(expected.message);
      }),
    );
  });

  it("rejects arrays and other values with its own message", async () => {
    await assert(
      property(
        oneof(array(integer()), anything({ withMap: true, withDate: true })),
        string(),
        (value, message) => {
          const result = setOf(number(), message)(value as never);
          expect(result.validate).toBe(false);
          expect(result.message).toBe(message);
        },
      ),
    );
  });
});
