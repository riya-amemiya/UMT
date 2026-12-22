import {
  assert,
  constantFrom,
  integer,
  nat,
  property,
  tuple,
} from "fast-check";

import type { HoursType } from "$/clock/hoursType";
import type { HoursTypeInt } from "$/clock/hoursTypeInt";
import type { MillisecondsType } from "$/clock/millisecondsType";
import type { MillisecondsTypeInt } from "$/clock/millisecondsTypeInt";
import type { MinutesType } from "$/clock/minutesType";
import type { MinutesTypeInt } from "$/clock/minutesTypeInt";
import type { DayTypeInt } from "$/date/dayTypeInt";
import type { MonTypeInt } from "$/date/monTypeInt";
import { OneDayMs, OneHourMs, OneMinuteMs } from "@/Consts/clock";
import { newDateInt, newDateString } from "@/Date/new";

describe("newDateInt properties", () => {
  // Reading the fields from an existing date skips wall clocks that a clock
  // change jumped over.
  const dates = tuple(integer({ min: 2, max: 150_000 }), nat(OneDayMs - 1)).map(
    ([day, ms]) => new Date(2012, 0, day, 0, 0, 0, ms),
  );

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rebuilds a date from its local fields with a one-based month", async () => {
    await assert(
      property(dates, (date) => {
        expect(
          newDateInt(
            date.getFullYear(),
            (date.getMonth() + 1) as MonTypeInt,
            date.getDate() as DayTypeInt<MonTypeInt>,
            date.getHours() as HoursTypeInt,
            date.getMinutes() as MinutesTypeInt,
            date.getSeconds() as MinutesTypeInt,
            date.getMilliseconds() as MillisecondsTypeInt,
          ),
        ).toEqual(date);
      }),
    );
  });

  it("falls on the requested day by default at or ahead of UTC", async () => {
    await assert(
      property(dates, integer({ min: 0, max: 14 }), (date, offset) => {
        vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(
          -offset * 60,
        );
        const created = newDateInt(
          date.getFullYear(),
          (date.getMonth() + 1) as MonTypeInt,
          date.getDate() as DayTypeInt<MonTypeInt>,
        );
        expect(created.getFullYear()).toBe(date.getFullYear());
        expect(created.getMonth()).toBe(date.getMonth());
        expect(created.getDate()).toBe(date.getDate());
      }),
    );
  });

  // The default hour is the UTC offset itself, so at UTC-5 it is -5 and
  // newDateInt(2025, 1, 1) returns 2024-12-31 19:00 instead of January 1.
  it.fails("falls on the requested day behind UTC", async () => {
    vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(300);
    await assert(
      property(dates, (date) => {
        expect(
          newDateInt(
            date.getFullYear(),
            (date.getMonth() + 1) as MonTypeInt,
            date.getDate() as DayTypeInt<MonTypeInt>,
          ).getDate(),
        ).toBe(date.getDate());
      }),
      { examples: [[new Date(2025, 0, 1, 12)]] },
    );
  });
});

describe("newDateString properties", () => {
  const days = integer({ min: 0, max: 3_652_058 }).map((day) => {
    const date = new Date("0001-01-01T00:00:00Z");
    date.setUTCDate(1 + day);
    return date;
  });
  const hours = nat(23).map(
    (hour) => String(hour).padStart(2, "0") as HoursType,
  );
  const minutes = nat(59).map(
    (minute) => String(minute).padStart(2, "0") as MinutesType,
  );
  const milliseconds = nat(999).map(
    (ms) => String(ms).padStart(3, "0") as MillisecondsType,
  );
  const dateText = (date: Date) =>
    date.toISOString().slice(0, 10) as `${number}-01-01`;

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads the fields as UTC minus the time difference", async () => {
    await assert(
      property(
        days,
        hours,
        minutes,
        minutes,
        milliseconds,
        hours,
        (day, hour, minute, second, ms, timeDifference) => {
          expect(
            newDateString(
              dateText(day),
              hour,
              minute,
              second,
              ms,
              timeDifference,
            ).getTime(),
          ).toBe(
            day.getTime() +
              (Number(hour) - Number(timeDifference)) * OneHourMs +
              Number(minute) * OneMinuteMs +
              Number(second) * 1000 +
              Number(ms),
          );
        },
      ),
    );
  });

  it("defaults to midnight UTC in every local time zone", async () => {
    await assert(
      property(
        days,
        constantFrom(-840, -330, 0, 210, 720),
        (day, localOffset) => {
          vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(
            localOffset,
          );
          expect(newDateString(dateText(day))).toEqual(day);
        },
      ),
    );
  });
});
