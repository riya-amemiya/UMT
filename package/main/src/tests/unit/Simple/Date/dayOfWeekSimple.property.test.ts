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
const hosts = constantFrom(
  { zone: "Asia/Tokyo", timezoneOffset: -540 },
  { zone: "UTC", timezoneOffset: 0 },
  { zone: "America/New_York", timezoneOffset: 300 },
  { zone: "America/Los_Angeles", timezoneOffset: 480 },
);

describe("dayOfWeekSimple properties", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("returns the calendar weekday for every format on every host", async () => {
    await assert(
      property(
        calendarDate,
        separator,
        constantFrom(1, 2),
        hosts,
        (
          { year, mon, day, weekday },
          mark,
          digits,
          { zone, timezoneOffset },
        ) => {
          vi.stubEnv("TZ", zone);
          expect(new Date(2025, 0, 1).getTimezoneOffset()).toBe(timezoneOffset);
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
      {
        examples: [
          [
            { year: 2022, mon: 1, day: 2 as 1, weekday: 0 },
            "-",
            2,
            { zone: "America/New_York", timezoneOffset: 300 },
          ],
        ],
      },
    );
  });

  it("takes missing parts from the current date at the given offset", async () => {
    await assert(
      property(
        calendarDate,
        hours,
        hosts,
        (
          { year, mon, day, weekday },
          timeDifference,
          { zone, timezoneOffset },
        ) => {
          vi.stubEnv("TZ", zone);
          expect(new Date(2025, 0, 1).getTimezoneOffset()).toBe(timezoneOffset);
          vi.setSystemTime(Date.UTC(year, mon - 1, day, 12 - timeDifference));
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
