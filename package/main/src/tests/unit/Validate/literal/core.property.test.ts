import {
  anything,
  assert,
  bigInt,
  boolean,
  constantFrom,
  double,
  oneof,
  property,
  string,
} from "fast-check";

import { literal } from "@/Validate/literal";

const edgeValues: (string | number | bigint | null | undefined)[] = [
  "",
  "0",
  "null",
  "undefined",
  0,
  -0,
  1,
  0n,
  1n,
  null,
  undefined,
];

const literalValue = () =>
  oneof(string(), double(), boolean(), bigInt(), constantFrom(...edgeValues));

describe("literal properties", () => {
  it("accepts its own value unless that value is NaN", async () => {
    await assert(
      property(literalValue(), string(), (value, message) => {
        const isMatching = !Number.isNaN(value);
        const result = literal(value, message)(value);
        expect(result.validate).toBe(isMatching);
        expect(result.message).toBe(isMatching ? "" : message);
        expect(result.type).toBe(value);
      }),
      { examples: [[Number.NaN, "never equal"]] },
    );
  });

  it("tells two values apart like strict equality does", async () => {
    await assert(
      property(
        literalValue(),
        oneof(literalValue(), anything()),
        (expected, value) => {
          expect(literal(expected)(value as never).validate).toBe(
            [expected].includes(value as never) && !Number.isNaN(expected),
          );
        },
      ),
      { examples: [[0, -0]] },
    );
  });

  it("does not convert between a number and its string form", async () => {
    await assert(
      property(double(), string(), (value, message) => {
        const result = literal(value, message)(String(value) as never);
        expect(result.validate).toBe(false);
        expect(result.message).toBe(message);
      }),
    );
  });
});
