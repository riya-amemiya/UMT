import {
  anything,
  assert,
  constantFrom,
  oneof,
  property,
  string as stringArbitrary,
} from "fast-check";

import { IsString } from "@/Decorator/IsString";
import { Nullable } from "@/Decorator/Nullable";
import { Schema } from "@/Decorator/Schema";
import { validateInstance } from "@/Decorator/validateInstance";
import type { StandardSchemaV1 } from "@/Validate/standardSchema";

const value = oneof(
  constantFrom(null, undefined, ""),
  stringArbitrary(),
  anything(),
);

describe("Nullable properties", () => {
  it("accepts null besides the values that the other rules accept", async () => {
    await assert(
      property(value, (input) => {
        class Box {
          @Nullable
          @IsString
          field: unknown = input;
        }
        expect(validateInstance(new Box()).type).toBe(
          input === null || typeof input === "string" ? "success" : "error",
        );
      }),
    );
  });

  it("gives the same result above and below another decorator", async () => {
    await assert(
      property(value, (input) => {
        class Above {
          @Nullable
          @IsString
          field: unknown = input;
        }
        class Below {
          @IsString
          @Nullable
          field: unknown = input;
        }
        expect(validateInstance(new Above()).type).toBe(
          validateInstance(new Below()).type,
        );
      }),
    );
  });

  it("skips the other rules for null only", async () => {
    await assert(
      property(value, (input) => {
        const validate = vi.fn(() => ({ issues: [{ message: "rejected" }] }));
        const schema: StandardSchemaV1 = {
          "~standard": { version: 1, vendor: "test", validate },
        };
        class Box {
          @Nullable
          @Schema(schema)
          field: unknown = input;
        }
        expect(validateInstance(new Box()).type).toBe(
          input === null ? "success" : "error",
        );
        expect(validate).toHaveBeenCalledTimes(input === null ? 0 : 1);
      }),
    );
  });
});
