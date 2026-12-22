import {
  assert,
  constantFrom,
  date as dateArbitrary,
  integer,
  nat,
  property,
} from "fast-check";

import type { HoursTypeInt } from "$/clock/hoursTypeInt";
import type { DayTypeInt } from "$/date/dayTypeInt";
import type { MonTypeInt } from "$/date/monTypeInt";
import { OneHourMs } from "@/Consts/clock";
import { birthday } from "@/Date/birthday";

describe("birthday properties", () => {
  const hosts = constantFrom(
    { zone: "Asia/Tokyo", timezoneOffset: -540 },
    { zone: "UTC", timezoneOffset: 0 },
    { zone: "America/Los_Angeles", timezoneOffset: 480 },
  );
  const offsets = nat(23).map((hours) => hours as HoursTypeInt);
  const clocks = integer({
    min: Date.UTC(1971, 0, 1),
    max: Date.UTC(2400, 0, 1),
  });
  const births = dateArbitrary({
    min: new Date("1900-01-01T00:00:00Z"),
    max: new Date("2400-12-31T00:00:00Z"),
    noInvalidDate: true,
  }).map((date) => ({
    year: date.getUTCFullYear(),
    month: (date.getUTCMonth() + 1) as MonTypeInt,
    day: date.getUTCDate() as DayTypeInt<MonTypeInt>,
  }));

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("counts the anniversaries that have passed at the offset on every host", async () => {
    await assert(
      property(
        hosts,
        clocks,
        births,
        offsets,
        ({ zone, timezoneOffset }, clock, { year, month, day }, offset) => {
          vi.stubEnv("TZ", zone);
          expect(new Date(2025, 0, 1).getTimezoneOffset()).toBe(timezoneOffset);
          vi.spyOn(Date, "now").mockReturnValue(clock);
          let anniversaries = 0;
          while (
            Date.UTC(year + anniversaries + 1, month - 1, day) <=
            clock + offset * OneHourMs
          ) {
            anniversaries += 1;
          }
          expect(birthday(year, month, day, offset)).toBe(anniversaries);
        },
      ),
      {
        examples: [
          [
            { zone: "Asia/Tokyo", timezoneOffset: -540 },
            Date.UTC(2025, 3, 4, 7),
            { year: 2000, month: 4, day: 5 },
            9,
          ],
          [
            { zone: "America/Los_Angeles", timezoneOffset: 480 },
            Date.UTC(2025, 0, 1, 12),
            { year: 2000, month: 1, day: 2 },
            0,
          ],
        ],
      },
    );
  });

  // Someone born on February 29 turns a year older on March 1 in common years.
  it("raises the age at midnight of the offset on every host", async () => {
    await assert(
      property(
        hosts,
        births,
        integer({ min: 1, max: 120 }),
        offsets,
        ({ zone, timezoneOffset }, { year, month, day }, age, offset) => {
          vi.stubEnv("TZ", zone);
          expect(new Date(2025, 0, 1).getTimezoneOffset()).toBe(timezoneOffset);
          const midnight =
            Date.UTC(year + age, month - 1, day) - offset * OneHourMs;
          vi.spyOn(Date, "now").mockReturnValue(midnight - 1);
          expect(birthday(year, month, day, offset)).toBe(age - 1);
          vi.spyOn(Date, "now").mockReturnValue(midnight);
          expect(birthday(year, month, day, offset)).toBe(age);
        },
      ),
    );
  });

  it("grows by one for each year that passes", async () => {
    await assert(
      property(
        clocks,
        integer({ min: 1, max: 12 }).map((month) => month as MonTypeInt),
        integer({ min: 1, max: 28 }).map(
          (day) => day as DayTypeInt<MonTypeInt>,
        ),
        integer({ min: 1, max: 100 }),
        (clock, month, day, years) => {
          vi.spyOn(Date, "now").mockReturnValue(clock);
          const birthYear = new Date(clock).getUTCFullYear() - 1;
          expect(birthday(birthYear - years, month, day)).toBe(
            birthday(birthYear, month, day) + years,
          );
        },
      ),
    );
  });
});
