import { anything, assert, constantFrom, property, string } from "fast-check";

import { unwrap } from "@/Tool/unwrap";

describe("unwrap properties", () => {
  it("returns any value other than null and undefined untouched", async () => {
    await assert(
      property(
        anything().filter((value) => value !== null && value !== undefined),
        string(),
        (value, message) => {
          expect(unwrap(value, message)).toBe(value);
        },
      ),
    );
  });

  it("throws an Error with the given message for null and undefined", async () => {
    await assert(
      property(
        constantFrom(null, undefined),
        string({ unit: "binary" }),
        (value, message) => {
          expect(() => unwrap(value, message)).toThrow(new Error(message));
        },
      ),
    );
  });
});
