import {
  assert,
  constantFrom,
  date as dateArbitrary,
  integer,
  nat,
  property,
  tuple,
} from "fast-check";

import {
  OneDayMs,
  OneHourMs,
  OneMinuteMs,
  OneSecondMs,
  OneWeekMs,
} from "@/Consts/clock";
import { addDuration } from "@/Date/addDuration";

describe("addDuration properties", () => {
  const fixedUnits = constantFrom(
    ["ms", 1] as const,
    ["s", OneSecondMs] as const,
    ["m", OneMinuteMs] as const,
    ["h", OneHourMs] as const,
    ["d", OneDayMs] as const,
    ["w", OneWeekMs] as const,
  );
  const amounts = integer({ min: -240, max: 240 });
  // No zone has changed its clocks between 08:00 and 20:00 since 2012. Outside
  // of these hours the time of day can move by the length of a clock change.
  // Days below 1 count back from the end of the previous month.
  const wallClocks = tuple(
    integer({ min: 2033, max: 9000 }),
    nat(11),
    integer({ min: -3, max: 28 }),
    integer({ min: 8 * OneHourMs, max: 20 * OneHourMs - 1 }),
  );
  const dates = wallClocks.map(
    ([year, month, day, time]) => new Date(year, month, day, 0, 0, 0, time),
  );
  const addMonthsOnUtcCalendar = (date: Date, months: number): Date => {
    const target = Date.UTC(date.getFullYear(), date.getMonth() + months);
    const next = Date.UTC(date.getFullYear(), date.getMonth() + months + 1);
    return new Date(
      new Date(target).getUTCFullYear(),
      new Date(target).getUTCMonth(),
      Math.min(date.getDate(), (next - target) / OneDayMs),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds(),
      date.getMilliseconds(),
    );
  };

  it("adds a multiple of the unit length for fixed units", async () => {
    await assert(
      property(
        dateArbitrary({
          min: new Date("0001-01-01T00:00:00Z"),
          max: new Date("9999-12-31T00:00:00Z"),
          noInvalidDate: true,
        }),
        integer({ min: -100_000, max: 100_000 }),
        fixedUnits,
        (date, amount, [unit, length]) => {
          expect(
            addDuration(date, amount, unit).getTime() - date.getTime(),
          ).toBe(amount * length);
        },
      ),
    );
  });

  it("keeps the wall clock and clamps the day to the target month for months", async () => {
    await assert(
      property(dates, amounts, (date, amount) => {
        expect(addDuration(date, amount, "M")).toEqual(
          addMonthsOnUtcCalendar(date, amount),
        );
      }),
    );
  });

  it("treats a year as twelve months", async () => {
    await assert(
      property(dates, integer({ min: -20, max: 20 }), (date, amount) => {
        expect(addDuration(date, amount, "y")).toEqual(
          addDuration(date, amount * 12, "M"),
        );
      }),
    );
  });

  it("adds up over consecutive month steps when no day is clamped", async () => {
    await assert(
      property(
        wallClocks.filter(([, , day]) => day >= 1),
        integer({ min: -120, max: 120 }),
        integer({ min: -120, max: 120 }),
        ([year, month, day, time], first, second) => {
          const date = new Date(year, month, day, 0, 0, 0, time);
          expect(
            addDuration(addDuration(date, first, "M"), second, "M"),
          ).toEqual(addDuration(date, first + second, "M"));
        },
      ),
    );
  });

  it("returns a new date and leaves the input unchanged", async () => {
    await assert(
      property(
        dates,
        amounts,
        constantFrom("ms", "s", "m", "h", "d", "w", "M", "y"),
        (date, amount, unit) => {
          const before = date.getTime();
          expect(addDuration(date, amount, unit)).not.toBe(date);
          expect(addDuration(date, 0, unit).getTime()).toBe(before);
          expect(date.getTime()).toBe(before);
        },
      ),
    );
  });

  // For year 0 the length of the target month is read from 1900, so January 31
  // plus one month gives February 28. Year 0 is a leap year: expected February 29.
  it.fails("reaches February 29 in leap years below 100", async () => {
    await assert(
      property(nat(24), (cycle) => {
        const date = new Date(0);
        date.setFullYear(cycle * 4, 0, 31);
        expect(addDuration(date, 1, "M").getDate()).toBe(29);
      }),
      { examples: [[0]] },
    );
  });
});
