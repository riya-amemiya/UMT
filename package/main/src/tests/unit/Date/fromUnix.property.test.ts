import { assert, date as dateArbitrary, integer, property } from "fast-check";

import { fromUnix } from "@/Date/fromUnix";
import { toUnix } from "@/Date/toUnix";

describe("fromUnix properties", () => {
  const dates = dateArbitrary({ noInvalidDate: true });

  it("restores a date from its millisecond timestamp", async () => {
    await assert(
      property(dates, (date) => {
        expect(fromUnix(toUnix(date, "ms"), "ms")).toEqual(date);
      }),
    );
  });

  it("restores a date to the second from its default timestamp", async () => {
    await assert(
      property(dates, (date) => {
        const lost = date.getTime() - fromUnix(toUnix(date)).getTime();
        expect(lost).toBeGreaterThanOrEqual(0);
        expect(lost).toBeLessThan(1000);
      }),
    );
  });

  it("restores a date from its timestamp in fractional seconds", async () => {
    // Fractional seconds of dates much further away are too coarse.
    const nearDates = dateArbitrary({
      min: new Date("0000-01-01T00:00:00Z"),
      max: new Date("9999-12-31T00:00:00Z"),
      noInvalidDate: true,
    });
    await assert(
      property(nearDates, (date) => {
        expect(fromUnix(date.getTime() / 1000)).toEqual(date);
      }),
      { examples: [[new Date(1001)], [new Date(-1001)]] },
    );
  });

  it("reads seconds by default, a thousand times coarser than ms", async () => {
    await assert(
      property(
        integer({ min: -8_640_000_000_000, max: 8_640_000_000_000 }),
        (seconds) => {
          expect(fromUnix(seconds)).toEqual(fromUnix(seconds * 1000, "ms"));
          expect(fromUnix(seconds, "s")).toEqual(fromUnix(seconds));
        },
      ),
    );
  });
});
