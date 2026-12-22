import {
  anything,
  array,
  assert,
  boolean,
  constantFrom,
  oneof,
  option,
  property,
  record,
  string,
} from "fast-check";

import { core } from "@/Validate/core";

describe("core properties", () => {
  it("checks the type first and then the rules in order", async () => {
    await assert(
      property(
        oneof(string(), anything()),
        array(
          record({
            isPassing: boolean(),
            message: option(string(), { nil: undefined }),
          }),
        ),
        string(),
        (value, rules, typeMessage) => {
          const failure = rules.find(({ isPassing }) => !isPassing);
          const isString = typeof value === "string";
          expect(
            core<string>("string")(
              value as never,
              rules.map(({ isPassing, message }) => ({
                type: "string",
                validate: () => isPassing,
                message,
              })),
              typeMessage,
            ),
          ).toEqual({
            validate: isString && failure === undefined,
            message: isString ? (failure?.message ?? "") : typeMessage,
            type: "string",
          });
        },
      ),
    );
  });

  it("gives two different types no value in common", async () => {
    await assert(
      property(
        anything(),
        constantFrom("string", "number", "boolean"),
        (value, type) => {
          const accepting = [
            core<string>("string")(value as never),
            core<number>("number")(value as never),
            core<boolean>("boolean")(value as never),
          ].filter((result) => result.validate);
          expect(accepting.length).toBeLessThanOrEqual(1);
          expect(accepting.some((result) => result.type === type)).toBe(
            typeof value === type,
          );
        },
      ),
    );
  });
});
