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
import { OneDayMs, OneHourMs } from "@/Consts/clock";
import { dayOfWeek } from "@/Date/dayOfWeek";

describe("dayOfWeek properties", () => {
  const hosts = constantFrom(
    { zone: "Asia/Tokyo", timezoneOffset: -540 },
    { zone: "UTC", timezoneOffset: 0 },
    { zone: "America/Los_Angeles", timezoneOffset: 480 },
  );
  const offsets = nat(23).map((hours) => hours as HoursTypeInt);
  const days = dateArbitrary({
    min: new Date("0100-01-01T00:00:00Z"),
    max: new Date("9999-12-31T00:00:00Z"),
    noInvalidDate: true,
  }).map((date) => new Date(date.toISOString().slice(0, 10)));
  const fieldsOf = (day: Date) => ({
    year: day.getUTCFullYear(),
    mon: (day.getUTCMonth() + 1) as MonTypeInt,
    day: day.getUTCDate() as DayTypeInt<MonTypeInt>,
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("matches the calendar for a full date on every host", async () => {
    await assert(
      property(
        hosts,
        days,
        offsets,
        ({ zone, timezoneOffset }, day, offset) => {
          vi.stubEnv("TZ", zone);
          expect(new Date(2025, 0, 1).getTimezoneOffset()).toBe(timezoneOffset);
          expect(dayOfWeek(fieldsOf(day), offset)).toBe(day.getUTCDay());
        },
      ),
      {
        examples: [
          [
            { zone: "America/Los_Angeles", timezoneOffset: 480 },
            new Date("2025-01-01T00:00:00Z"),
            9,
          ],
        ],
      },
    );
  });

  it("takes missing fields from the current date at the offset on every host", async () => {
    await assert(
      property(
        hosts,
        days,
        nat(OneDayMs - 1),
        offsets,
        integer({ min: 1, max: 28 }),
        ({ zone, timezoneOffset }, today, time, offset, day) => {
          vi.stubEnv("TZ", zone);
          expect(new Date(2025, 0, 1).getTimezoneOffset()).toBe(timezoneOffset);
          vi.spyOn(Date, "now").mockReturnValue(
            today.getTime() + time - offset * OneHourMs,
          );
          const { year, mon } = fieldsOf(today);
          const weekday = new Date(Date.UTC(year, mon - 1, day)).getUTCDay();
          expect(
            dayOfWeek({ mon, day: day as DayTypeInt<MonTypeInt> }, offset),
          ).toBe(weekday);
          expect(
            dayOfWeek({ day: day as DayTypeInt<MonTypeInt> }, offset),
          ).toBe(weekday);
          expect(dayOfWeek({}, offset)).toBe(today.getUTCDay());
        },
      ),
    );
  });

  it("returns the weekday at the offset without fields on every host", async () => {
    await assert(
      property(
        hosts,
        days,
        nat(OneDayMs - 1),
        offsets,
        ({ zone, timezoneOffset }, day, time, offset) => {
          vi.stubEnv("TZ", zone);
          expect(new Date(2025, 0, 1).getTimezoneOffset()).toBe(timezoneOffset);
          vi.spyOn(Date, "now").mockReturnValue(
            day.getTime() + time - offset * OneHourMs,
          );
          expect(dayOfWeek(undefined, offset)).toBe(day.getUTCDay());
        },
      ),
      {
        examples: [
          [
            { zone: "Asia/Tokyo", timezoneOffset: -540 },
            new Date("2025-04-04T00:00:00Z"),
            15 * OneHourMs,
            9,
          ],
        ],
      },
    );
  });

  it("uses an offset of 9 hours by default", async () => {
    await assert(
      property(days, nat(OneDayMs - 1), (day, time) => {
        vi.spyOn(Date, "now").mockReturnValue(day.getTime() + time);
        expect(dayOfWeek()).toBe(dayOfWeek(undefined, 9));
      }),
    );
  });
});
