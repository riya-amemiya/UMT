import { assert, integer, nat, property } from "fast-check";

import { OneDayMs } from "@/Consts/clock";
import { endOf } from "@/Date/endOf";
import { getQuarter } from "@/Date/getQuarter";
import { startOf } from "@/Date/startOf";

describe("getQuarter properties", () => {
  it("numbers each block of three months in order", async () => {
    await assert(
      property(
        integer({ min: 2012, max: 9998 }),
        integer({ min: 1, max: 4 }),
        nat(2),
        integer({ min: 1, max: 28 }),
        (year, quarter, month, day) => {
          expect(
            getQuarter(new Date(year, (quarter - 1) * 3 + month, day, 12)),
          ).toBe(quarter);
        },
      ),
    );
  });

  it("is constant from startOf to endOf the quarter and changes around it", async () => {
    await assert(
      property(
        integer({ min: 100, max: 150_000 }),
        nat(OneDayMs - 1),
        (day, ms) => {
          const date = new Date(2012, 0, day, 0, 0, 0, ms);
          const quarter = getQuarter(date);
          const start = startOf(date, "quarter");
          const end = endOf(date, "quarter");
          expect(getQuarter(start)).toBe(quarter);
          expect(getQuarter(end)).toBe(quarter);
          expect(getQuarter(new Date(start.getTime() - 1))).toBe(
            quarter === 1 ? 4 : quarter - 1,
          );
          expect(getQuarter(new Date(end.getTime() + 1))).toBe(
            quarter === 4 ? 1 : quarter + 1,
          );
        },
      ),
    );
  });
});
