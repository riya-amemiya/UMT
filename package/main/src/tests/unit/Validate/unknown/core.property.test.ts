import { anything, assert, property } from "fast-check";

import { unknown } from "@/Validate/unknown";

describe("unknown properties", () => {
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
          expect(unknown()(value)).toEqual({
            validate: true,
            message: "",
            type: "unknown",
          });
        },
      ),
    );
  });

  it("hands the same value back through Standard Schema", async () => {
    await assert(
      property(anything({ withBigInt: true, withDate: true }), (value) => {
        const result = unknown()["~standard"].validate(value);
        expect("value" in result && Object.is(result.value, value)).toBe(true);
      }),
    );
  });
});
