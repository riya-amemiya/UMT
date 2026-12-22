import {
  anything,
  assert,
  constantFrom,
  oneof,
  property,
  string as stringArbitrary,
} from "fast-check";

import { IsString } from "@/Decorator/IsString";
import { Optional } from "@/Decorator/Optional";
import { Schema } from "@/Decorator/Schema";
import { validateInstance } from "@/Decorator/validateInstance";
import type { StandardSchemaV1 } from "@/Validate/standardSchema";

const value = oneof(
  constantFrom(null, undefined, ""),
  stringArbitrary(),
  anything(),
);

describe("Optional properties", () => {
  it("accepts undefined besides the values that the other rules accept", async () => {
    await assert(
      property(value, (input) => {
        class Box {
          @Optional
          @IsString
          field: unknown = input;
        }
        expect(validateInstance(new Box()).type).toBe(
          input === undefined || typeof input === "string"
            ? "success"
            : "error",
        );
      }),
    );
  });

  it("gives the same result above and below another decorator", async () => {
    await assert(
      property(value, (input) => {
        class Above {
          @Optional
          @IsString
          field: unknown = input;
        }
        class Below {
          @IsString
          @Optional
          field: unknown = input;
        }
        expect(validateInstance(new Above()).type).toBe(
          validateInstance(new Below()).type,
        );
      }),
    );
  });

  it("skips the other rules for undefined only", async () => {
    await assert(
      property(value, (input) => {
        const validate = vi.fn(() => ({ issues: [{ message: "rejected" }] }));
        const schema: StandardSchemaV1 = {
          "~standard": { version: 1, vendor: "test", validate },
        };
        class Box {
          @Optional
          @Schema(schema)
          field: unknown = input;
        }
        expect(validateInstance(new Box()).type).toBe(
          input === undefined ? "success" : "error",
        );
        expect(validate).toHaveBeenCalledTimes(input === undefined ? 0 : 1);
      }),
    );
  });
});
