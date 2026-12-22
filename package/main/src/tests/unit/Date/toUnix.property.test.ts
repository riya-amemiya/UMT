import {
  assert,
  constantFrom,
  date as dateArbitrary,
  integer,
  property,
} from "fast-check";

import { fromUnix } from "@/Date/fromUnix";
import { toUnix } from "@/Date/toUnix";

describe("toUnix properties", () => {
  const dates = dateArbitrary({ noInvalidDate: true });

  it("inverts fromUnix for whole seconds and milliseconds", async () => {
    await assert(
      property(
        integer({ min: -8_640_000_000_000, max: 8_640_000_000_000 }),
        constantFrom("s", "ms"),
        (timestamp, unit) => {
          expect(toUnix(fromUnix(timestamp, unit), unit)).toBe(timestamp);
        },
      ),
    );
  });

  it("floors to the second that contains the date, also before the epoch", async () => {
    await assert(
      property(dates, (date) => {
        const seconds = toUnix(date);
        expect(Number.isInteger(seconds)).toBe(true);
        expect(seconds * 1000).toBeLessThanOrEqual(date.getTime());
        expect((seconds + 1) * 1000).toBeGreaterThan(date.getTime());
      }),
    );
  });

  it("keeps every millisecond in the ms unit", async () => {
    await assert(
      property(dates, (date) => {
        expect(toUnix(date, "ms")).toBe(date.getTime());
      }),
    );
  });
});
