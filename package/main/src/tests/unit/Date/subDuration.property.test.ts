import {
  assert,
  constantFrom,
  date as dateArbitrary,
  integer,
  nat,
  property,
  tuple,
} from "fast-check";

import { OneHourMs } from "@/Consts/clock";
import { addDuration } from "@/Date/addDuration";
import { subDuration } from "@/Date/subDuration";

describe("subDuration properties", () => {
  // No zone has changed its clocks between 08:00 and 20:00 since 2012. Outside
  // of these hours the time of day can move by the length of a clock change.
  const times = integer({ min: 8 * OneHourMs, max: 20 * OneHourMs - 1 });
  const calendarUnits = constantFrom("M", "y");

  it("undoes addDuration for fixed units", async () => {
    await assert(
      property(
        dateArbitrary({
          min: new Date("0001-01-01T00:00:00Z"),
          max: new Date("9999-12-31T00:00:00Z"),
          noInvalidDate: true,
        }),
        integer({ min: -100_000, max: 100_000 }),
        constantFrom("ms", "s", "m", "h", "d", "w"),
        (date, amount, unit) => {
          expect(
            subDuration(addDuration(date, amount, unit), amount, unit),
          ).toEqual(date);
        },
      ),
    );
  });

  it("undoes addDuration for months and years when no day is clamped", async () => {
    await assert(
      property(
        tuple(
          integer({ min: 2033, max: 9000 }),
          nat(11),
          integer({ min: 1, max: 28 }),
          times,
        ),
        integer({ min: -20, max: 20 }),
        calendarUnits,
        ([year, month, day, time], amount, unit) => {
          const date = new Date(year, month, day, 0, 0, 0, time);
          expect(
            subDuration(addDuration(date, amount, unit), amount, unit),
          ).toEqual(date);
        },
      ),
    );
  });

  it("comes back to the same month, up to three days earlier, at month ends", async () => {
    await assert(
      property(
        integer({ min: 2033, max: 9000 }),
        nat(11),
        integer({ min: -2, max: 0 }),
        times,
        integer({ min: -20, max: 20 }),
        calendarUnits,
        (year, month, day, time, amount, unit) => {
          const date = new Date(year, month, day, 0, 0, 0, time);
          const back = subDuration(
            addDuration(date, amount, unit),
            amount,
            unit,
          );
          expect(back.getFullYear()).toBe(date.getFullYear());
          expect(back.getMonth()).toBe(date.getMonth());
          expect(date.getDate() - back.getDate()).toBeGreaterThanOrEqual(0);
          expect(date.getDate() - back.getDate()).toBeLessThanOrEqual(3);
        },
      ),
    );
  });

  it("adds the negated amount", async () => {
    await assert(
      property(
        integer({ min: 2033, max: 9000 }),
        nat(11),
        integer({ min: -3, max: 28 }),
        times,
        integer({ min: -20, max: 20 }),
        constantFrom("ms", "s", "m", "h", "d", "w", "M", "y"),
        (year, month, day, time, amount, unit) => {
          const date = new Date(year, month, day, 0, 0, 0, time);
          expect(subDuration(date, amount, unit)).toEqual(
            addDuration(date, -amount, unit),
          );
        },
      ),
    );
  });
});
