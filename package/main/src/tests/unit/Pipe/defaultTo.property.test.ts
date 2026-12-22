import { anything, assert, constantFrom, property } from "fast-check";

import { defaultTo } from "@/Pipe/defaultTo";
import { pipe } from "@/Tool/pipe";

describe("defaultTo properties", () => {
  it("returns the default value for null and undefined", async () => {
    await assert(
      property(constantFrom(null, undefined), anything(), (value, fallback) => {
        expect(pipe(value, defaultTo(fallback))).toBe(fallback);
      }),
    );
  });

  it("returns every other value unchanged, falsy ones included", async () => {
    await assert(
      property(
        anything().filter((value) => value !== null && value !== undefined),
        anything(),
        (value, fallback) => {
          expect(pipe(value, defaultTo(fallback))).toBe(value);
        },
      ),
    );
  });

  it("uses the first default value that is not nullish", async () => {
    await assert(
      property(anything(), anything(), anything(), (value, first, second) => {
        expect(pipe(value, defaultTo(first), defaultTo(second))).toBe(
          [value, first].find(
            (candidate) => candidate !== null && candidate !== undefined,
          ) ?? second,
        );
      }),
    );
  });
});
