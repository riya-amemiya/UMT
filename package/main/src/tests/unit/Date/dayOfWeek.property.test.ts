import { assert, integer, nat, property } from "fast-check";

import type { HoursTypeInt } from "$/clock/hoursTypeInt";
import type { DayTypeInt } from "$/date/dayTypeInt";
import type { MonTypeInt } from "$/date/monTypeInt";
import { OneDayMs, OneHourMs } from "@/Consts/clock";
import { dayOfWeek } from "@/Date/dayOfWeek";
import { now } from "@/Date/now";

describe("dayOfWeek properties", () => {
  const offsets = nat(23).map((hours) => hours as HoursTypeInt);
  // Whole days from 2012 to 2422 as UTC midnights. Several zones skipped a whole
  // day up to 2011, none since.
  const days = integer({ min: 2, max: 150_000 }).map(
    (day) => new Date(Date.UTC(2012, 0, day)),
  );
  const fieldsOf = (day: Date) => ({
    year: day.getUTCFullYear(),
    mon: (day.getUTCMonth() + 1) as MonTypeInt,
    day: day.getUTCDate() as DayTypeInt<MonTypeInt>,
  });

  const tokyo = {
    getDay(this: Date): number {
      return new Date(this.getTime() + 9 * OneHourMs).getUTCDay();
    },
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("matches the UTC calendar for a full date at or ahead of UTC", async () => {
    await assert(
      property(
        days,
        integer({ min: 0, max: 14 }),
        offsets,
        (day, localOffset, offset) => {
          vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(
            -localOffset * 60,
          );
          expect(dayOfWeek(fieldsOf(day), offset)).toBe(day.getUTCDay());
        },
      ),
    );
  });

  it("takes a missing year and month from the current date", async () => {
    await assert(
      property(
        integer({ min: 2012, max: 9000 }),
        nat(11),
        // Between these days every zone agrees on the current month.
        integer({ min: 4, max: 25 }),
        nat(OneDayMs - 1),
        integer({ min: 1, max: 28 }),
        (year, month, clockDay, time, day) => {
          vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(0);
          vi.spyOn(Date, "now").mockReturnValue(
            Date.UTC(year, month, clockDay) + time,
          );
          const weekday = new Date(Date.UTC(year, month, day)).getUTCDay();
          expect(
            dayOfWeek({
              mon: (month + 1) as MonTypeInt,
              day: day as DayTypeInt<MonTypeInt>,
            }),
          ).toBe(weekday);
          expect(dayOfWeek({ day: day as DayTypeInt<MonTypeInt> })).toBe(
            weekday,
          );
        },
      ),
    );
  });

  it("reads the local weekday of now without fields", async () => {
    await assert(
      property(days, nat(OneDayMs - 1), offsets, (day, time, offset) => {
        vi.spyOn(Date, "now").mockReturnValue(day.getTime() + time);
        expect(dayOfWeek(undefined, offset)).toBe(now(offset).getDay());
      }),
    );
  });

  // now(9) is already shifted by nine hours, and getDay shifts it again on a
  // machine at UTC+9: on Friday 2025-04-04 15:00 in Tokyo, dayOfWeek() returns 6
  // instead of 5. The mocked getDay stands in for such a machine.
  it.fails("returns the weekday in Tokyo on a machine in Tokyo", async () => {
    vi.spyOn(Date.prototype, "getDay").mockImplementation(tokyo.getDay);
    await assert(
      property(
        days,
        integer({ min: 15 * OneHourMs, max: OneDayMs - 1 }),
        (day, time) => {
          vi.spyOn(Date, "now").mockReturnValue(
            day.getTime() + time - 9 * OneHourMs,
          );
          expect(dayOfWeek()).toBe(day.getUTCDay());
        },
      ),
      { examples: [[new Date("2025-04-04T00:00:00Z"), 15 * OneHourMs]] },
    );
  });

  // The fields go through newDateInt, whose default hour is negative behind UTC:
  // at UTC-5, 2025-01-01 is read as 2024-12-31 19:00, so 2 instead of 3.
  it.fails("matches the UTC calendar behind UTC", async () => {
    vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(300);
    await assert(
      property(days, (day) => {
        expect(dayOfWeek(fieldsOf(day))).toBe(day.getUTCDay());
      }),
      { examples: [[new Date("2025-01-01T00:00:00Z")]] },
    );
  });
});
