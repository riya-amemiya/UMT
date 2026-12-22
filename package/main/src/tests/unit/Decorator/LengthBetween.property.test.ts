import {
  anything,
  array,
  assert,
  constant,
  integer,
  nat,
  oneof,
  property,
  string as stringArbitrary,
  tuple,
  uint8Array,
} from "fast-check";

import { LengthBetween } from "@/Decorator/LengthBetween";
import { validateInstance } from "@/Decorator/validateInstance";

const range = tuple(nat({ max: 12 }), nat({ max: 12 })).map(
  ([minimum, width]) => ({ minimum, maximum: minimum + width }),
);

describe("LengthBetween properties", () => {
  it("accepts strings and arrays exactly when their length is in the range", async () => {
    await assert(
      property(
        range,
        oneof(
          stringArbitrary({ unit: "binary", maxLength: 25 }),
          array(anything(), { maxLength: 25 }),
        ),
        ({ minimum, maximum }, input) => {
          class Box {
            @LengthBetween(minimum, maximum) field: unknown = input;
          }
          const accepted = Array.from(
            { length: maximum - minimum + 1 },
            (_, index) => minimum + index,
          );
          expect(validateInstance(new Box()).type).toBe(
            accepted.includes(input.length) ? "success" : "error",
          );
        },
      ),
    );
  });

  it("accepts both ends of the range and rejects the lengths next to them", async () => {
    await assert(
      property(range, ({ minimum, maximum }) => {
        const validate = (length: number) => {
          class Box {
            @LengthBetween(minimum, maximum) field = "a".repeat(length);
          }
          return validateInstance(new Box()).type;
        };
        expect(validate(minimum)).toBe("success");
        expect(validate(maximum)).toBe("success");
        expect(validate(maximum + 1)).toBe("error");
        if (minimum > 0) {
          expect(validate(minimum - 1)).toBe("error");
        }
      }),
    );
  });

  it("rejects other values even when they have a length", async () => {
    await assert(
      property(
        oneof(
          constant(null),
          constant(undefined),
          integer(),
          uint8Array(),
          nat().map((length) => ({ length })),
        ),
        (input) => {
          class Box {
            @LengthBetween(0, Number.POSITIVE_INFINITY) field: unknown = input;
          }
          expect(validateInstance(new Box()).type).toBe("error");
        },
      ),
    );
  });

  it("states the field and the range in the message", async () => {
    await assert(
      property(range, ({ minimum, maximum }) => {
        class Box {
          @LengthBetween(minimum, maximum) field = null;
        }
        expect(validateInstance(new Box())).toEqual({
          type: "error",
          error: [
            {
              path: "field",
              message: `field length must be between ${minimum} and ${maximum}`,
            },
          ],
        });
      }),
    );
  });
});
