import {
  anything,
  assert,
  constantFrom,
  dictionary,
  property,
  string,
} from "fast-check";

import { every } from "@/Predicate/every";
import { matches } from "@/Predicate/matches";

const small = dictionary(
  constantFrom<string>("a", "b", "c", "__proto__"),
  constantFrom<unknown>(0, -0, 1, "", "1", false, null, undefined, Number.NaN),
);
const isNotNaN = (value: unknown): boolean => !Number.isNaN(value);

describe("matches properties", () => {
  it("accepts an object that extends the pattern, unless the pattern holds NaN", async () => {
    await assert(
      property(
        dictionary(string(), anything().filter(isNotNaN)),
        dictionary(string(), anything()),
        (pattern, extra) => {
          const object = Object.fromEntries([
            ...Object.entries(extra),
            ...Object.entries(pattern),
          ]);
          expect(matches(pattern)(object)).toBe(true);
        },
      ),
    );
  });

  it("rejects an object when one property of the pattern is another reference", async () => {
    await assert(
      property(
        dictionary(string(), anything()),
        string(),
        anything(),
        (object, key, value) => {
          const pattern = Object.fromEntries([
            ...Object.entries(object),
            [key, [value]],
          ]);
          expect(matches(pattern)(object)).toBe(false);
        },
      ),
    );
  });

  it("combines the properties of the pattern with a logical and", async () => {
    await assert(
      property(small, small, (pattern, object) => {
        expect(matches(pattern)(object)).toBe(
          every(
            ...Object.entries(pattern).map(
              ([key, value]) =>
                () =>
                  matches(Object.fromEntries([[key, value]]))(object),
            ),
          )(),
        );
      }),
    );
  });

  it("compares with strict equality", async () => {
    await assert(
      property(anything(), anything(), string(), (expected, actual, key) => {
        expect(
          matches(Object.fromEntries([[key, expected]]))(
            Object.fromEntries([[key, actual]]),
          ),
        ).toBe(expected === actual);
      }),
    );
  });
});
