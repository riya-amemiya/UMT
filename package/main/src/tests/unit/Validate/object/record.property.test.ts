import {
  anything,
  array,
  assert,
  dictionary,
  integer,
  oneof,
  property,
  string,
} from "fast-check";

import { map } from "@/Validate/map";
import { number } from "@/Validate/number";
import { record } from "@/Validate/object/record";
import { maxLength, string as stringValidator } from "@/Validate/string";

describe("record properties", () => {
  it("reports the first failing entry, checking its key before its value", async () => {
    await assert(
      property(
        dictionary(
          string({ maxLength: 4 }),
          oneof(integer(), integer(), integer(), string()),
        ),
        (value) => {
          const result = record(
            stringValidator([maxLength(3, "bad key")]),
            number([], "bad value"),
            "not a record",
          )(value as Record<string, number>);
          const messages = Object.entries(value).flatMap(([key, item]) => [
            ...(key.length > 3 ? ["bad key"] : []),
            ...(typeof item === "number" ? [] : ["bad value"]),
          ]);
          expect(result.validate).toBe(messages.length === 0);
          expect(result.message).toBe(messages[0] ?? "");
          expect(result.type).toBe(value);
        },
      ),
      { examples: [[Object.fromEntries([["__proto__", "x"]])]] },
    );
  });

  it("agrees with map() on the Map of the same entries", async () => {
    await assert(
      property(dictionary(string(), oneof(integer(), string())), (value) => {
        expect(
          record(stringValidator(), number())(value as never).validate,
        ).toBe(
          map(
            stringValidator(),
            number(),
          )(new Map(Object.entries(value)) as never).validate,
        );
      }),
    );
  });

  it("rejects arrays, primitives and null with its own message", async () => {
    await assert(
      property(
        oneof(
          array(integer()),
          anything().filter(
            (value) => typeof value !== "object" || value === null,
          ),
        ),
        string(),
        (value, message) => {
          const result = record(
            stringValidator(),
            number(),
            message,
          )(value as never);
          expect(result.validate).toBe(false);
          expect(result.message).toBe(message);
        },
      ),
    );
  });
});
