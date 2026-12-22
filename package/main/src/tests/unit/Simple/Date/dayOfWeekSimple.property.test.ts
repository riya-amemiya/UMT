import {
  assert,
  constantFrom,
  date as dateArbitrary,
  integer,
  property,
} from "fast-check";

import { dayOfWeekSimple } from "@/Simple/Date/dayOfWeekSimple";
import type { HoursTypeInt } from "$/clock/hoursTypeInt";

type Month = 1 | 3 | 5 | 7 | 8 | 10 | 12;

// The parts come from a UTC date, whose weekday is the reference.
const calendarDate = dateArbitrary({
  min: new Date("1900-01-01T00:00:00Z"),
  max: new Date("2200-12-31T00:00:00Z"),
  noInvalidDate: true,
}).map((value) => ({
  year: value.getUTCFullYear(),
  mon: (value.getUTCMonth() + 1) as Month,
  day: value.getUTCDate() as 1,
  weekday: value.getUTCDay(),
}));
const hours = integer({ min: 0, max: 23 }).map(
  (value) => value as HoursTypeInt,
);
const separator = constantFrom("-", ":", "/");
// getTimezoneOffset() of hosts at or east of UTC.
const easternOffset = constantFrom(0, -60, -330, -540, -840);

describe("dayOfWeekSimple properties", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("returns the calendar weekday for every format on hosts at or east of UTC", async () => {
    await assert(
      property(
        calendarDate,
        separator,
        constantFrom(1, 2),
        easternOffset,
        ({ year, mon, day, weekday }, mark, digits, offset) => {
          vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(offset);
          const text = [
            year,
            String(mon).padStart(digits, "0"),
            String(day).padStart(digits, "0"),
          ].join(mark);
          expect(dayOfWeekSimple(text as "2000-01-01")).toBe(weekday);
          expect(dayOfWeekSimple({ year, mon, day })).toBe(weekday);
          expect(dayOfWeekSimple(new Date(year, mon - 1, day, 12))).toBe(
            weekday,
          );
        },
      ),
    );
  });

  // In New York (getTimezoneOffset() = 300) dayOfWeekSimple("2022-01-02")
  // returns 6 (Saturday) instead of 0 (Sunday): the negative offset is used as
  // the hour of the day and moves the date back to January 1.
  it.fails("returns the calendar weekday on hosts west of UTC", async () => {
    await assert(
      property(
        calendarDate,
        constantFrom(60, 210, 300, 480, 660),
        ({ year, mon, day, weekday }, offset) => {
          vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(offset);
          expect(dayOfWeekSimple({ year, mon, day })).toBe(weekday);
        },
      ),
      { examples: [[{ year: 2022, mon: 1, day: 2 as 1, weekday: 0 }, 300]] },
    );
  });

  it("takes missing parts from the current date at the given offset", async () => {
    await assert(
      property(
        calendarDate,
        hours,
        easternOffset,
        ({ year, mon, day, weekday }, timeDifference, offset) => {
          vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(offset);
          // The shifted clock is read with local getters, so noon is local too.
          vi.setSystemTime(
            new Date(year, mon - 1, day, 12).getTime() -
              timeDifference * 60 * 60 * 1000,
          );
          expect(dayOfWeekSimple(undefined, timeDifference)).toBe(weekday);
          expect(dayOfWeekSimple({}, timeDifference)).toBe(weekday);
          expect(dayOfWeekSimple({ mon, day }, timeDifference)).toBe(weekday);
          expect(dayOfWeekSimple({ year, day }, timeDifference)).toBe(weekday);
          expect(dayOfWeekSimple({ year, mon }, timeDifference)).toBe(weekday);
        },
      ),
    );
  });
});
