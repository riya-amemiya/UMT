import { assert, integer, nat, property } from "fast-check";

import { OneDayMs } from "@/Consts/clock";
import { daysInMonth } from "@/Date/daysInMonth";
import { isLeapYear } from "@/Date/isLeapYear";

describe("daysInMonth properties", () => {
  it("matches the length of the month on the UTC calendar", async () => {
    await assert(
      property(
        integer({ min: 2, max: 150_000 }),
        nat(OneDayMs - 1),
        (day, ms) => {
          const date = new Date(2012, 0, day, 0, 0, 0, ms);
          const before = date.getTime();
          expect(daysInMonth(date)).toBe(
            (Date.UTC(date.getFullYear(), date.getMonth() + 1) -
              Date.UTC(date.getFullYear(), date.getMonth())) /
              OneDayMs,
          );
          expect(date.getTime()).toBe(before);
        },
      ),
    );
  });

  it("is the same for every day of the month", async () => {
    await assert(
      property(
        integer({ min: 2012, max: 9998 }),
        nat(11),
        nat(27),
        (year, month, days) => {
          const first = new Date(year, month, 1, 12);
          expect(daysInMonth(new Date(year, month, 1 + days, 12))).toBe(
            daysInMonth(first),
          );
          expect(
            daysInMonth(new Date(year, month, daysInMonth(first), 12)),
          ).toBe(daysInMonth(first));
        },
      ),
    );
  });

  it("adds up to the length of the year", async () => {
    await assert(
      // setFullYear keeps years below 100, which the Date constructor would move
      // to the 1900s.
      property(integer({ min: 0, max: 1799 }), (year) => {
        const lengths = Array.from({ length: 12 }, (_, month) => {
          const date = new Date(0);
          date.setFullYear(year, month, 15);
          return daysInMonth(date);
        });
        expect(lengths.reduce((sum, length) => sum + length, 0)).toBe(
          isLeapYear(year) ? 366 : 365,
        );
      }),
    );
  });
});
