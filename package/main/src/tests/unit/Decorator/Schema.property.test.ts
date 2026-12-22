import {
  anything,
  array,
  assert,
  boolean,
  double,
  func,
  oneof,
  property,
  string as stringArbitrary,
} from "fast-check";

import { Schema } from "@/Decorator/Schema";
import { validateInstance } from "@/Decorator/validateInstance";
import { arrayOf } from "@/Validate/array/arrayOf";
import { number } from "@/Validate/number";
import type {
  StandardSchemaV1,
  StandardSchemaV1Result,
} from "@/Validate/standardSchema";

const schemaOf = (
  validate: StandardSchemaV1["~standard"]["validate"],
): StandardSchemaV1 => ({
  "~standard": { version: 1, vendor: "test", validate },
});
const resultOf = (
  accepted: boolean,
  value: unknown,
): StandardSchemaV1Result<unknown> =>
  accepted ? { value } : { issues: [{ message: "rejected" }] };

describe("Schema properties", () => {
  it("agrees with the wrapped validator on every value", async () => {
    await assert(
      property(
        func<[unknown], boolean>(boolean()),
        anything(),
        (accepts, input) => {
          class Box {
            @Schema(schemaOf((value) => resultOf(accepts(value), value)))
            field: unknown = input;
          }
          expect(validateInstance(new Box())).toEqual(
            accepts(input)
              ? { type: "success", value: new Box() }
              : {
                  type: "error",
                  error: [
                    {
                      path: "field",
                      message: "field failed schema validation",
                    },
                  ],
                },
          );
        },
      ),
    );
  });

  it("hands the field value itself to the validator", async () => {
    await assert(
      property(anything(), (input) => {
        const received: unknown[] = [];
        class Box {
          @Schema(
            schemaOf((value) => {
              received.push(value);
              return { value };
            }),
          )
          field: unknown = input;
        }
        validateInstance(new Box());
        expect(received).toHaveLength(1);
        expect(received[0]).toBe(input);
      }),
    );
  });

  it("rejects every value when the validator is asynchronous", async () => {
    await assert(
      property(boolean(), anything(), (accepted, input) => {
        class Box {
          @Schema(
            schemaOf((value) => Promise.resolve(resultOf(accepted, value))),
          )
          field: unknown = input;
        }
        expect(validateInstance(new Box()).type).toBe("error");
      }),
    );
  });

  it("works with the UMT validators", async () => {
    await assert(
      property(
        array(double({ noNaN: true, noDefaultInfinity: true })),
        array(oneof(stringArbitrary(), boolean()), { minLength: 1 }),
        (numbers, others) => {
          class Valid {
            @Schema(arrayOf(number())) field: unknown = numbers;
          }
          class Invalid {
            @Schema(arrayOf(number())) field: unknown = [...numbers, ...others];
          }
          expect(validateInstance(new Valid()).type).toBe("success");
          expect(validateInstance(new Invalid()).type).toBe("error");
        },
      ),
    );
  });
});
