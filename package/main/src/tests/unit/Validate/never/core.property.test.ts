import { anything, assert, property, string } from "fast-check";

import { never } from "@/Validate/never";
import { optional } from "@/Validate/object/optional";
import { union } from "@/Validate/object/union";
import { string as stringValidator } from "@/Validate/string";

describe("never properties", () => {
  it("rejects every value with the configured message", async () => {
    await assert(
      property(
        anything({ withBigInt: true, withDate: true }),
        string(),
        (value, message) => {
          expect(never(message)(value)).toEqual({
            validate: false,
            message,
            type: "never",
          });
        },
      ),
    );
  });

  it("is the identity element of union", async () => {
    await assert(
      property(anything(), (value) => {
        expect(union(never(), stringValidator())(value as never).validate).toBe(
          stringValidator()(value as never).validate,
        );
      }),
    );
  });

  it("allows nothing but undefined when it is optional", async () => {
    await assert(
      property(anything(), (value) => {
        expect(optional(never())(value).validate).toBe(value === undefined);
      }),
    );
  });
});
