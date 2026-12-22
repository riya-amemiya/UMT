import {
  anything,
  array,
  assert,
  boolean,
  oneof,
  option,
  property,
  record,
  string as stringArbitrary,
} from "fast-check";

import { string } from "@/Validate/string";

describe("string properties", () => {
  it("accepts exactly the values of type string", async () => {
    await assert(
      property(
        oneof(stringArbitrary({ unit: "binary" }), anything()),
        stringArbitrary(),
        (value, message) => {
          const isString = typeof value === "string";
          expect(string([], message)(value as never)).toEqual({
            validate: isString,
            message: isString ? "" : message,
            type: "string",
          });
        },
      ),
    );
  });

  it("reports the message of the first rule that fails", async () => {
    await assert(
      property(
        stringArbitrary({ unit: "grapheme" }),
        array(
          record({
            isPassing: boolean(),
            message: option(stringArbitrary(), { nil: undefined }),
          }),
        ),
        (value, rules) => {
          const failure = rules.find(({ isPassing }) => !isPassing);
          expect(
            string(
              rules.map(({ isPassing, message }) => ({
                type: "string",
                validate: () => isPassing,
                message,
              })),
              "not a string",
            )(value),
          ).toEqual({
            validate: failure === undefined,
            message: failure?.message ?? "",
            type: "string",
          });
        },
      ),
    );
  });
});
