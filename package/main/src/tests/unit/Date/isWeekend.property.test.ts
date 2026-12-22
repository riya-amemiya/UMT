import { assert, integer, nat, property } from "fast-check";

import { OneDayMs } from "@/Consts/clock";
import { isWeekend } from "@/Date/isWeekend";

describe("isWeekend properties", () => {
  it("matches the weekday counted from a known Sunday", async () => {
    await assert(
      property(
        integer({ min: 0, max: 150_000 }),
        nat(OneDayMs - 1),
        (days, ms) => {
          const date = new Date(2012, 0, 8 + days, 0, 0, 0, ms);
          // 2012-01-08 was a Sunday.
          const daysSinceSunday = Math.round(
            (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
              Date.UTC(2012, 0, 8)) /
              OneDayMs,
          );
          expect(isWeekend(date)).toBe([0, 6].includes(daysSinceSunday % 7));
        },
      ),
    );
  });

  it("holds for exactly two of any seven consecutive days", async () => {
    await assert(
      property(integer({ min: 0, max: 150_000 }), (days) => {
        expect(
          Array.from(
            { length: 7 },
            (_, offset) => new Date(2012, 0, 8 + days + offset, 12),
          ).filter(isWeekend),
        ).toHaveLength(2);
      }),
    );
  });
});
