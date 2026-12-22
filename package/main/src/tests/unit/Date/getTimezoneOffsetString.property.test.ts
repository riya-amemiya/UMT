import { assert, date as dateArbitrary, integer, property } from "fast-check";

import { getTimezoneOffsetString } from "@/Date/getTimezoneOffsetString";

describe("getTimezoneOffsetString properties", () => {
  it("encodes the offset as sign, two-digit hours and two-digit minutes", async () => {
    await assert(
      property(integer({ min: -1439, max: 1439 }), (offset) => {
        const text = getTimezoneOffsetString(
          Object.assign(new Date(0), { getTimezoneOffset: () => -offset }),
        );
        expect(text).toMatch(/^[+-]\d{2}:[0-5]\d$/);
        expect(text.startsWith("-")).toBe(offset < 0);
        expect(Number(text.slice(1, 3)) * 60 + Number(text.slice(4))).toBe(
          Math.abs(offset),
        );
      }),
      { examples: [[0]] },
    );
  });

  it("identifies the instant when appended to the local wall clock", async () => {
    await assert(
      property(
        // Zones with an offset that is not a whole minute ended in 1972.
        dateArbitrary({
          min: new Date("1973-01-01T00:00:00Z"),
          max: new Date("9999-12-30T00:00:00Z"),
          noInvalidDate: true,
        }),
        (date) => {
          const wallClock = new Date(
            Date.UTC(
              date.getFullYear(),
              date.getMonth(),
              date.getDate(),
              date.getHours(),
              date.getMinutes(),
              date.getSeconds(),
              date.getMilliseconds(),
            ),
          )
            .toISOString()
            .slice(0, -1);
          expect(new Date(wallClock + getTimezoneOffsetString(date))).toEqual(
            date,
          );
        },
      ),
    );
  });
});
