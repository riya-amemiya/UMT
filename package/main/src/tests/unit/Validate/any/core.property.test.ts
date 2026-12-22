import { anything, assert, property } from "fast-check";

import { any } from "@/Validate/any";

describe("any properties", () => {
  it("accepts every value with an empty message", async () => {
    await assert(
      property(
        anything({
          withBigInt: true,
          withDate: true,
          withMap: true,
          withNullPrototype: true,
          withSet: true,
        }),
        (value) => {
          expect(any()(value)).toEqual({
            validate: true,
            message: "",
            type: "any",
          });
        },
      ),
    );
  });

  it("hands the same value back through Standard Schema", async () => {
    await assert(
      property(anything({ withBigInt: true, withDate: true }), (value) => {
        const result = any()["~standard"].validate(value);
        expect("value" in result && Object.is(result.value, value)).toBe(true);
      }),
    );
  });
});
