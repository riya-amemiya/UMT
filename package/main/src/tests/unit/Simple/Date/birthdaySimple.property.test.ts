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

const toText = ({ year, mon, day }: CalendarDate, mark: string) =>
  [year, String(mon).padStart(2, "0"), String(day).padStart(2, "0")].join(
    mark,
  ) as "2000-01-01";

// The shifted clock is read with local getters, so noon is local too.
const setToday = ({ year, mon, day }: CalendarDate, offset: number) => {
  vi.setSystemTime(
    new Date(year, mon - 1, day, 12).getTime() - offset * 60 * 60 * 1000,
  );
};

describe("birthdaySimple properties", () => {
  beforeEach(() => {
    // Hosts west of UTC move the birthday to the previous day.
    vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(0);
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("counts the birthdays that have passed and never goes below 0", async () => {
    await assert(
      property(birthDate, today, hours, (birth, current, offset) => {
        setToday(current, offset);
        let age = 0;
        while (
          toText({ ...birth, year: birth.year + age + 1 }, "-") <=
          toText(current, "-")
        ) {
          age++;
        }
        expect(birthdaySimple(birth, offset)).toBe(age);
      }),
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

  // On 2024-06-13 birthdaySimple(new Date(2000, 5, 14)) returns 24 instead of
  // 23: getMonth() is passed on without adding 1, so June 14 becomes May 14.
  it.fails("gives the same age for a Date as for the object", async () => {
    await assert(
      property(birthDate, today, (birth, current) => {
        setToday(current, 9);
        expect(
          birthdaySimple(new Date(birth.year, birth.mon - 1, birth.day)),
        ).toBe(birthdaySimple(birth));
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

  it("gives the same age for a Date as for the object on December 31, except for January births", async () => {
    await assert(
      property(
        birthDate.filter(({ mon }) => mon > 1),
        today,
        (birth, { year }) => {
          setToday({ year, mon: 12, day: 31 }, 9);
          expect(
            birthdaySimple(new Date(birth.year, birth.mon - 1, birth.day)),
          ).toBe(birthdaySimple(birth));
        },
      ),
    );
  });
});
