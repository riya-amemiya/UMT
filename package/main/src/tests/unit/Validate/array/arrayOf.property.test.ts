import {
  anything,
  array,
  assert,
  integer,
  oneof,
  property,
  string,
} from "fast-check";

import { arrayOf } from "@/Validate/array/arrayOf";
import { number } from "@/Validate/number";
import { string as stringValidator } from "@/Validate/string";

describe("arrayOf properties", () => {
  it("accepts an array exactly when every element is accepted", async () => {
    await assert(
      property(array(oneof(string(), string(), anything())), (values) => {
        const result = arrayOf(stringValidator())(values as string[]);
        expect(result.validate).toBe(
          values.every((value) => typeof value === "string"),
        );
        expect(result.type).toBe(values);
      }),
    );
  });

  it("reports the message of the first element that fails", async () => {
    await assert(
      property(array(integer({ min: -5, max: 5 })), (values) => {
        const validator = arrayOf(
          number([
            { type: "number", validate: (n) => n > -3, message: "too small" },
            { type: "number", validate: (n) => n < 3, message: "too large" },
          ]),
          "not an array",
        );
        const [failure] = values
          .filter((value) => Math.abs(value) >= 3)
          .map((value) => (value > 0 ? "too large" : "too small"));
        expect(validator(values).message).toBe(failure ?? "");
      }),
    );
  });

  it("rejects array-likes, sets and other values with its own message", async () => {
    await assert(
      property(
        oneof(
          anything({ withSet: true, withMap: true }).filter(
            (value) => !Array.isArray(value),
          ),
          array(string()).map((values) => ({
            ...values,
            length: values.length,
          })),
          array(string()).map((values) => new Set(values)),
        ),
        string(),
        (value, message) => {
          const result = arrayOf(stringValidator(), message)(value as never);
          expect(result.validate).toBe(false);
          expect(result.message).toBe(message);
        },
      ),
    );
  });

  it("nests, so that a matrix is valid when its flattened rows are", async () => {
    await assert(
      property(array(array(oneof(integer(), string()))), (rows) => {
        expect(arrayOf(arrayOf(number()))(rows as number[][]).validate).toBe(
          arrayOf(number())(rows.flat() as number[]).validate,
        );
      }),
    );
  });
});
