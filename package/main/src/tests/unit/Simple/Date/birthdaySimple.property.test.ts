import {
  assert,
  constantFrom,
  date as dateArbitrary,
  integer,
  oneof,
  property,
} from "fast-check";

import { birthdaySimple } from "@/Simple/Date/birthdaySimple";
import type { HoursTypeInt } from "$/clock/hoursTypeInt";

interface CalendarDate {
  year: number;
  mon: number;
  day: number;
}

const calendarDate = (from: string, to: string) =>
  dateArbitrary({
    min: new Date(from),
    max: new Date(to),
    noInvalidDate: true,
  }).map(
    (value): CalendarDate => ({
      year: value.getUTCFullYear(),
      mon: value.getUTCMonth() + 1,
      day: value.getUTCDate(),
    }),
  );
const birthDate = oneof(
  calendarDate("1900-01-01T00:00:00Z", "2100-12-31T00:00:00Z"),
  integer({ min: 475, max: 525 })
    .map((value): CalendarDate => ({ year: value * 4, mon: 2, day: 29 }))
    .filter(({ year }) => year !== 1900 && year !== 2100),
);
const today = calendarDate("1970-01-02T00:00:00Z", "2150-12-31T00:00:00Z");
const hours = integer({ min: 0, max: 23 }).map(
  (value) => value as HoursTypeInt,
);

const hosts = constantFrom(
  { zone: "Asia/Tokyo", timezoneOffset: -540 },
  { zone: "UTC", timezoneOffset: 0 },
  { zone: "America/Los_Angeles", timezoneOffset: 480 },
);

const toText = ({ year, mon, day }: CalendarDate, mark: string) =>
  [year, String(mon).padStart(2, "0"), String(day).padStart(2, "0")].join(
    mark,
  ) as "2000-01-01";

const setToday = ({ year, mon, day }: CalendarDate, offset: number) => {
  vi.setSystemTime(Date.UTC(year, mon - 1, day, 12 - offset));
};

describe("birthdaySimple properties", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("counts the birthdays that have passed and never goes below 0 on every host", async () => {
    await assert(
      property(
        birthDate,
        today,
        hours,
        hosts,
        (birth, current, offset, { zone, timezoneOffset }) => {
          vi.stubEnv("TZ", zone);
          expect(new Date(2025, 0, 1).getTimezoneOffset()).toBe(timezoneOffset);
          setToday(current, offset);
          let age = 0;
          while (
            toText({ ...birth, year: birth.year + age + 1 }, "-") <=
            toText(current, "-")
          ) {
            age++;
          }
          expect(birthdaySimple(birth, offset)).toBe(age);
        },
      ),
    );
  });

  it("gives the same age for every separator as for the object", async () => {
    await assert(
      property(
        birthDate,
        today,
        constantFrom("-", ":", "/"),
        hours,
        (birth, current, mark, offset) => {
          setToday(current, offset);
          expect(birthdaySimple(toText(birth, mark), offset)).toBe(
            birthdaySimple(birth, offset),
          );
        },
      ),
    );
  });

  it("uses an offset of 9 hours by default", async () => {
    await assert(
      property(birthDate, today, (birth, current) => {
        setToday(current, 9);
        expect(birthdaySimple(birth)).toBe(birthdaySimple(birth, 9));
      }),
    );
  });

  it("reads the local calendar day of a Date", async () => {
    await assert(
      property(birthDate, today, (birth, current) => {
        setToday(current, 9);
        const date = new Date(birth.year, birth.mon - 1, birth.day);
        expect(birthdaySimple(date)).toBe(
          birthdaySimple({
            year: date.getFullYear(),
            mon: date.getMonth() + 1,
            day: date.getDate(),
          }),
        );
      }),
      {
        examples: [
          [
            { year: 2000, mon: 6, day: 14 },
            { year: 2024, mon: 6, day: 13 },
          ],
        ],
      },
    );
  });
});
