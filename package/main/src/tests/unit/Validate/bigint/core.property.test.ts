import {
  anything,
  array,
  assert,
  bigInt,
  boolean,
  oneof,
  option,
  property,
  record,
  string,
} from "fast-check";

import { bigint } from "@/Validate/bigint";

describe("bigint properties", () => {
  it("accepts exactly the values of type bigint", async () => {
    await assert(
      property(
        oneof(bigInt(), anything({ withBigInt: true })),
        string(),
        (value, message) => {
          const isBigInt = typeof value === "bigint";
          expect(bigint([], message)(value as never)).toEqual({
            validate: isBigInt,
            message: isBigInt ? "" : message,
            type: "bigint",
          });
        },
      ),
    );
  });

  it("reports the message of the first rule that fails", async () => {
    await assert(
      property(
        bigInt(),
        array(
          record({
            isPassing: boolean(),
            message: option(string(), { nil: undefined }),
          }),
        ),
        (value, rules) => {
          const failure = rules.find(({ isPassing }) => !isPassing);
          expect(
            bigint(
              rules.map(({ isPassing, message }) => ({
                type: "bigint",
                validate: () => isPassing,
                message,
              })),
              "not a bigint",
            )(value),
          ).toEqual({
            validate: failure === undefined,
            message: failure?.message ?? "",
            type: "bigint",
          });
        },
      ),
    );
  });

  it("passes the value itself to every rule", async () => {
    await assert(
      property(bigInt(), bigInt(), (value, minimum) => {
        expect(
          bigint([
            { type: "bigint", validate: (candidate) => candidate >= minimum },
          ])(value).validate,
        ).toBe(value >= minimum);
      }),
    );
  });
});
