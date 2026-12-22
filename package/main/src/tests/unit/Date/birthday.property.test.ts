import { assert, integer, nat, pre, property, tuple } from "fast-check";

import type { HoursTypeInt } from "$/clock/hoursTypeInt";
import type { DayTypeInt } from "$/date/dayTypeInt";
import type { MonTypeInt } from "$/date/monTypeInt";
import { OneDayMs, OneHourMs } from "@/Consts/clock";
import { birthday } from "@/Date/birthday";

describe("birthday properties", () => {
  const offsets = nat(23).map((hours) => hours as HoursTypeInt);
  const clocks = integer({
    min: Date.UTC(2012, 0, 5),
    max: Date.UTC(2400, 0, 1),
  });
  const births = tuple(
    integer({ min: 1900, max: 2400 }),
    integer({ min: 1, max: 12 }).map((month) => month as MonTypeInt),
    integer({ min: 1, max: 28 }).map((day) => day as DayTypeInt<MonTypeInt>),
  );
  const isNearAnniversary = (
    clock: number,
    month: number,
    day: number,
  ): boolean =>
    [-1, 0, 1].some(
      (years) =>
        Math.abs(
          Date.UTC(new Date(clock).getUTCFullYear() + years, month - 1, day) -
            clock,
        ) <
        3 * OneDayMs,
    );

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Within a day or two of the anniversary the result depends on the local time
  // zone of the machine, see the failing test below.
  it("counts the anniversaries that have passed, never below zero", async () => {
    await assert(
      property(clocks, births, offsets, (clock, [year, month, day], offset) => {
        pre(!isNearAnniversary(clock, month, day));
        vi.spyOn(Date, "now").mockReturnValue(clock);
        let anniversaries = 0;
        while (Date.UTC(year + anniversaries + 1, month - 1, day) <= clock) {
          anniversaries += 1;
        }
        expect(birthday(year, month, day, offset)).toBe(anniversaries);
      }),
    );
  });

  it("grows by one for each year that passes", async () => {
    await assert(
      property(
        clocks,
        births,
        integer({ min: 1, max: 100 }),
        (clock, [, month, day], years) => {
          pre(!isNearAnniversary(clock, month, day));
          vi.spyOn(Date, "now").mockReturnValue(clock);
          const birthYear = new Date(clock).getUTCFullYear() - 1;
          expect(birthday(birthYear - years, month, day)).toBe(
            birthday(birthYear, month, day) + years,
          );
        },
      ),
    );
  });

  // The birth date goes through newDateInt, whose default hour is negative
  // behind UTC: at UTC-5, someone born on 2000-01-02 turns 25 on 2025-01-01.
  it.fails("does not count a birthday early behind UTC", async () => {
    vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(300);
    await assert(
      property(births, nat(100), ([year, month, day], age) => {
        vi.spyOn(Date, "now").mockReturnValue(
          Date.UTC(year + age + 1, month - 1, day) - 12 * OneHourMs,
        );
        expect(birthday(year, month, day, 0)).toBe(age);
      }),
      { examples: [[[2000, 1, 2], 24]] },
    );
  });
});
