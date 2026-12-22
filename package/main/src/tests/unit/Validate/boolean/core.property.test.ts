import {
  anything,
  assert,
  boolean as booleanArbitrary,
  oneof,
  property,
  string,
} from "fast-check";

import { boolean } from "@/Validate/boolean";

describe("boolean properties", () => {
  it("accepts exactly true and false", async () => {
    await assert(
      property(
        oneof(booleanArbitrary(), anything({ withBigInt: true })),
        (value) => {
          expect(boolean()(value as never).validate).toBe(
            value === true || value === false,
          );
        },
      ),
    );
  });

  it("reports the configured message only on failure", async () => {
    await assert(
      property(
        oneof(booleanArbitrary(), anything()),
        string(),
        (value, message) => {
          const result = boolean(message)(value as never);
          expect(result.message).toBe(result.validate ? "" : message);
          expect(result.type).toBe("boolean");
        },
      ),
    );
  });
});
