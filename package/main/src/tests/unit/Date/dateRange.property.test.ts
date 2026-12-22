import { assert, date as dateArbitrary, integer, property } from "fast-check";

import { OneDayMs } from "@/Consts/clock";
import { dateRange } from "@/Date/dateRange";

describe("dateRange properties", () => {
  const starts = dateArbitrary({
    min: new Date("0001-01-01T00:00:00Z"),
    max: new Date("9999-01-01T00:00:00Z"),
    noInvalidDate: true,
  });

  it("steps by 24 hours from the start and stops at the last step within the end", async () => {
    await assert(
      property(
        starts,
        integer({ min: 0, max: 60 * OneDayMs }),
        (start, distance) => {
          expect(
            dateRange(start, new Date(start.getTime() + distance)).map(
              (date) => date.getTime() - start.getTime(),
            ),
          ).toEqual(
            Array.from(
              { length: Math.floor(distance / OneDayMs) + 1 },
              (_, index) => index * OneDayMs,
            ),
          );
        },
      ),
    );
  });

  it("lists every UTC calendar day once, both ends included", async () => {
    await assert(
      property(
        integer({ min: 0, max: 100_000 }),
        integer({ min: 0, max: 60 }),
        (day, length) => {
          const start = new Date(Date.UTC(2000, 0, 1 + day));
          const end = new Date(Date.UTC(2000, 0, 1 + day + length));
          expect(dateRange(start, end)).toEqual(
            Array.from(
              { length: length + 1 },
              (_, index) => new Date(Date.UTC(2000, 0, 1 + day + index)),
            ),
          );
        },
      ),
    );
  });

  it("is empty when the end precedes the start", async () => {
    await assert(
      property(
        starts,
        integer({ min: 1, max: 60 * OneDayMs }),
        (start, distance) => {
          expect(
            dateRange(start, new Date(start.getTime() - distance)),
          ).toEqual([]);
        },
      ),
    );
  });

  it("returns instances that are independent of the arguments", async () => {
    await assert(
      property(
        starts,
        integer({ min: 0, max: 5 * OneDayMs }),
        (start, distance) => {
          const end = new Date(start.getTime() + distance);
          const before = start.getTime();
          for (const date of dateRange(start, end)) {
            date.setTime(0);
          }
          expect(start.getTime()).toBe(before);
          expect(end.getTime()).toBe(before + distance);
        },
      ),
    );
  });
});
