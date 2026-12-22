import {
  anything,
  array,
  assert,
  constantFrom,
  oneof,
  property,
} from "fast-check";

import { isNotNullish } from "@/Predicate/isNotNullish";

describe("isNotNullish properties", () => {
  it("is true exactly for the values that the ?? operator keeps", async () => {
    const replacement = {};
    await assert(
      property(anything(), (value) => {
        expect(isNotNullish(value)).toBe(
          (value ?? replacement) !== replacement,
        );
      }),
    );
  });

  it("removes exactly null and undefined as an array filter", async () => {
    await assert(
      property(
        array(
          oneof(
            constantFrom<unknown>(null, undefined, 0, "", false, Number.NaN),
            anything(),
          ),
        ),
        (values) => {
          const kept = values.filter(isNotNullish);
          expect(kept).not.toContain(null);
          expect(kept).not.toContain(undefined);
          expect(values.length - kept.length).toBe(
            values.filter((value) => value === null).length +
              values.filter((value) => value === undefined).length,
          );
        },
      ),
    );
  });
});
