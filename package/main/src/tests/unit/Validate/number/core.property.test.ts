import {
  anything,
  array,
  assert,
  boolean,
  double,
  oneof,
  option,
  property,
  record,
  string,
} from "fast-check";

import { number } from "@/Validate/number";

describe("number properties", () => {
  it("accepts every value of type number, NaN and infinities included", async () => {
    await assert(
      property(
        oneof(double(), anything({ withBigInt: true })),
        string(),
        (value, message) => {
          const isNumber = typeof value === "number";
          expect(number([], message)(value as never)).toEqual({
            validate: isNumber,
            message: isNumber ? "" : message,
            type: "number",
          });
        },
      ),
    );
  });

  it("reports the message of the first rule that fails", async () => {
    await assert(
      property(
        double(),
        array(
          record({
            isPassing: boolean(),
            message: option(string(), { nil: undefined }),
          }),
        ),
        (value, rules) => {
          const failure = rules.find(({ isPassing }) => !isPassing);
          expect(
            number(
              rules.map(({ isPassing, message }) => ({
                type: "number",
                validate: () => isPassing,
                message,
              })),
              "not a number",
            )(value),
          ).toEqual({
            validate: failure === undefined,
            message: failure?.message ?? "",
            type: "number",
          });
        },
      ),
    );
  });
});
