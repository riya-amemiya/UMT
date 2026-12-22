import { assert, constantFrom, integer, nat, property } from "fast-check";

import {
  OneDayMs,
  OneHourMs,
  OneMinuteMs,
  OneMonthMs,
  OneMonthMs28,
  OneMonthMs29,
  OneMonthMs31,
  OneSecondMs,
  OneWeekMs,
  OneYearMs,
  OneYearMs366,
} from "@/Consts/clock";
import { convertTime } from "@/Time/convertTime";

describe("clock constants properties", () => {
  const amounts = integer({ min: -1000, max: 1000 });
  const years = integer({ min: 100, max: 9998 });

  it("agree with convertTime", async () => {
    await assert(
      property(
        amounts,
        constantFrom(
          ["seconds", OneSecondMs] as const,
          ["minutes", OneMinuteMs] as const,
          ["hours", OneHourMs] as const,
        ),
        (amount, [unit, length]) => {
          expect(convertTime(amount, unit, "milliseconds")).toBe(
            amount * length,
          );
        },
      ),
    );
  });

  it("agree with carrying overflowing UTC date fields", async () => {
    await assert(
      property(years, nat(11), amounts, (year, month, amount) => {
        const start = Date.UTC(year, month);
        expect(Date.UTC(year, month, 1, 0, 0, amount) - start).toBe(
          amount * OneSecondMs,
        );
        expect(Date.UTC(year, month, 1, 0, amount) - start).toBe(
          amount * OneMinuteMs,
        );
        expect(Date.UTC(year, month, 1, amount) - start).toBe(
          amount * OneHourMs,
        );
        expect(Date.UTC(year, month, 1 + amount) - start).toBe(
          amount * OneDayMs,
        );
        expect(Date.UTC(year, month, 1 + 7 * amount) - start).toBe(
          amount * OneWeekMs,
        );
      }),
    );
  });

  it("cover the length of every UTC month and year", async () => {
    await assert(
      property(years, nat(11), (year, month) => {
        const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
        const monthLengths: Record<number, number> = {
          28: OneMonthMs28,
          29: OneMonthMs29,
          30: OneMonthMs,
          31: OneMonthMs31,
        };
        expect(Date.UTC(year, month + 1) - Date.UTC(year, month)).toBe(
          monthLengths[lastDay],
        );
        expect(Date.UTC(year + 1, 0) - Date.UTC(year, 0)).toBe(
          new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1
            ? OneYearMs366
            : OneYearMs,
        );
      }),
    );
  });
});
