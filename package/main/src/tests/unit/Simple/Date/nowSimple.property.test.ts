import {
  assert,
  date as dateArbitrary,
  integer,
  property,
  string as stringArbitrary,
} from "fast-check";

import { nowSimple } from "@/Simple/Date/nowSimple";
import type { HoursType } from "$/clock/hoursType";
import type { HoursTypeInt } from "$/clock/hoursTypeInt";

const instant = dateArbitrary({
  min: new Date("1970-01-01T00:00:00Z"),
  max: new Date("2200-01-01T00:00:00Z"),
  noInvalidDate: true,
});
const hours = integer({ min: 0, max: 23 }).map(
  (value) => value as HoursTypeInt,
);

describe("nowSimple properties", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("moves the clock forward by the given number of hours", async () => {
    await assert(
      property(instant, hours, (current, offset) => {
        vi.setSystemTime(current);
        expect(nowSimple(offset).getTime() - current.getTime()).toBe(
          offset * 60 * 60 * 1000,
        );
      }),
    );
  });

  it("accepts a two-digit string in place of the number", async () => {
    await assert(
      property(instant, hours, (current, offset) => {
        vi.setSystemTime(current);
        expect(
          nowSimple(String(offset).padStart(2, "0") as HoursType).getTime(),
        ).toBe(nowSimple(offset).getTime());
      }),
    );
  });

  it("falls back to an offset of 9 hours without a usable offset", async () => {
    await assert(
      property(
        instant,
        stringArbitrary().filter((text) => Number.isNaN(Number(text))),
        (current, text) => {
          vi.setSystemTime(current);
          expect(nowSimple().getTime()).toBe(nowSimple(9).getTime());
          expect(nowSimple(text as HoursType).getTime()).toBe(
            nowSimple(9).getTime(),
          );
        },
      ),
    );
  });
});
