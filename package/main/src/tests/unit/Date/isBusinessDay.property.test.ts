import { array, assert, integer, property, tuple } from "fast-check";

import { OneHourMs } from "@/Consts/clock";
import { isBusinessDay } from "@/Date/isBusinessDay";
import { isWeekend } from "@/Date/isWeekend";

describe("isBusinessDay properties", () => {
  const days = integer({ min: 2, max: 150_000 });
  // No zone has changed its clocks between 08:00 and 20:00 since 2012, so the
  // constructed date stays on the requested day.
  const times = integer({ min: 8 * OneHourMs, max: 20 * OneHourMs - 1 });
  const offsets = array(tuple(integer({ min: -5, max: 5 }), times));

  it("is the complement of isWeekend without holidays", async () => {
    await assert(
      property(days, times, (day, time) => {
        const date = new Date(2012, 0, day, 0, 0, 0, time);
        expect(isBusinessDay(date)).toBe(!isWeekend(date));
      }),
    );
  });

  it("excludes a weekday exactly when a holiday falls on it at any time", async () => {
    await assert(
      property(days, times, offsets, (day, time, holidays) => {
        const date = new Date(2012, 0, day, 0, 0, 0, time);
        expect(
          isBusinessDay(
            date,
            holidays.map(
              ([offset, holidayTime]) =>
                new Date(2012, 0, day + offset, 0, 0, 0, holidayTime),
            ),
          ),
        ).toBe(!isWeekend(date) && holidays.every(([offset]) => offset !== 0));
      }),
    );
  });
});
