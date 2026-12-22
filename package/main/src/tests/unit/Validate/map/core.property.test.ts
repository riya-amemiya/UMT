import {
  anything,
  array,
  assert,
  integer,
  map as mapArbitrary,
  oneof,
  property,
  string,
  tuple,
} from "fast-check";

import { map } from "@/Validate/map";
import { number } from "@/Validate/number";
import { string as stringValidator } from "@/Validate/string";

describe("map properties", () => {
  it("accepts every Map when no entry validator is given", async () => {
    await assert(
      property(mapArbitrary(anything(), anything()), (value) => {
        const result = map()(value);
        expect(result.validate).toBe(true);
        expect(result.message).toBe("");
        expect(result.type).toBe(value);
      }),
    );
  });

  it("reports the first failing entry, checking its key before its value", async () => {
    await assert(
      property(
        mapArbitrary(
          oneof(string(), string(), string(), integer()),
          oneof(integer(), integer(), integer(), string()),
        ),
        (value) => {
          const result = map(
            stringValidator([], "bad key"),
            number([], "bad value"),
            "not a map",
          )(value as Map<string, number>);
          const messages = [...value].flatMap(([key, item]) => [
            ...(typeof key === "string" ? [] : ["bad key"]),
            ...(typeof item === "number" ? [] : ["bad value"]),
          ]);
          expect(result.validate).toBe(messages.length === 0);
          expect(result.message).toBe(messages[0] ?? "");
        },
      ),
    );
  });

  it("ignores the side for which no validator is given", async () => {
    await assert(
      property(
        mapArbitrary(oneof(string(), integer()), oneof(string(), integer())),
        (value) => {
          expect(map(stringValidator())(value as never).validate).toBe(
            [...value.keys()].every((key) => typeof key === "string"),
          );
          expect(map(undefined, number())(value as never).validate).toBe(
            [...value.values()].every((item) => typeof item === "number"),
          );
        },
      ),
    );
  });

  it("rejects entry arrays and other values with its own message", async () => {
    await assert(
      property(
        oneof(
          array(tuple(string(), integer())),
          anything({ withSet: true, withDate: true }),
        ),
        string(),
        (value, message) => {
          const result = map(undefined, undefined, message)(value as never);
          expect(result.validate).toBe(false);
          expect(result.message).toBe(message);
        },
      ),
    );
  });
});
