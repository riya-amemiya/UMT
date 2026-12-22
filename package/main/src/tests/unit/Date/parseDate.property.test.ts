import {
  assert,
  constantFrom,
  date as dateArbitrary,
  integer,
  nat,
  property,
  shuffledSubarray,
  string as stringArbitrary,
  tuple,
} from "fast-check";

import { OneDayMs } from "@/Consts/clock";
import { format } from "@/Date/format";
import { parseDate } from "@/Date/parseDate";

describe("parseDate properties", () => {
  // The Date constructor picks the first pass through an hour that a clock
  // change repeats, and so does parseDate for a pattern without an offset.
  const wallClocks = tuple(
    integer({ min: 2, max: 150_000 }),
    nat(OneDayMs - 1),
  ).map(([day, ms]) => new Date(2012, 0, day, 0, 0, 0, ms));
  // Zones with an offset that is not a whole minute ended in 1972.
  const instants = dateArbitrary({
    min: new Date("1973-01-01T00:00:00Z"),
    max: new Date("9999-12-30T00:00:00Z"),
    noInvalidDate: true,
  });
  const patterns = tuple(
    constantFrom("MM", "M"),
    constantFrom("DD", "D", "d DD"),
    constantFrom("HH", "H", "hh A", "h a", "[at] A hh"),
    constantFrom("mm", "m"),
    constantFrom("ss", "s"),
    constantFrom(" ", "/", ", ", "[ of ]", "-.*"),
  ).chain(([month, day, hour, minute, second, separator]) =>
    shuffledSubarray(["YYYY", month, day, hour, minute, second, "SSS"], {
      minLength: 7,
    }).map((parts) => parts.join(separator)),
  );
  const twoDigits = nat(99).map((value) => String(value).padStart(2, "0"));

  it("restores a local date from any order and style of its fields", async () => {
    await assert(
      property(wallClocks, patterns, (date, pattern) => {
        expect(parseDate(format(date, pattern), pattern)).toEqual(date);
      }),
    );
  });

  it("restores the exact instant when the pattern has an offset", async () => {
    await assert(
      property(
        instants,
        patterns,
        constantFrom("Z", "ZZ"),
        (date, pattern, offset) => {
          expect(
            parseDate(
              format(date, `${pattern} ${offset}`),
              `${pattern} ${offset}`,
            ),
          ).toEqual(date);
        },
      ),
    );
  });

  it("agrees with the built-in ISO 8601 parser for any offset", async () => {
    await assert(
      property(
        dateArbitrary({
          min: new Date("0000-01-01T00:00:00Z"),
          max: new Date("9999-12-31T23:59:59.999Z"),
          noInvalidDate: true,
        }),
        constantFrom("+", "-"),
        nat(23),
        nat(59),
        (fields, sign, hours, minutes) => {
          const text = `${fields.toISOString().slice(0, -1)}${sign}${String(
            hours,
          ).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
          expect(parseDate(text, "YYYY-MM-DDTHH:mm:ss.SSSZ")).toEqual(
            new Date(text),
          );
        },
      ),
    );
  });

  it("reads two-digit years as 2000 to 2099", async () => {
    await assert(
      property(nat(99), nat(11), (year, month) => {
        const date = new Date(2000 + year, month, 1);
        expect(parseDate(format(date, "YY-MM"), "YY-MM")).toEqual(date);
      }),
    );
  });

  it("accepts a date exactly when it exists on the calendar", async () => {
    await assert(
      property(
        integer({ min: 2012, max: 9999 }),
        twoDigits,
        twoDigits,
        (year, month, day) => {
          const calendar = new Date(
            Date.UTC(year, Number(month) - 1, Number(day)),
          );
          const text = `${year}-${month}-${day}`;
          expect(Number.isNaN(parseDate(text, "YYYY-MM-DD").getTime())).toBe(
            calendar.toISOString().slice(0, 10) !== text,
          );
        },
      ),
    );
  });

  it("accepts a time exactly when every field is in range", async () => {
    await assert(
      property(twoDigits, twoDigits, twoDigits, (hour, minute, second) => {
        const text = `${hour}:${minute}:${second}`;
        const inRange = Number(minute) <= 59 && Number(second) <= 59;
        expect(Number.isNaN(parseDate(text, "HH:mm:ss").getTime())).toBe(
          !(inRange && Number(hour) <= 23),
        );
        expect(Number.isNaN(parseDate(text, "hh:mm:ss").getTime())).toBe(
          !(inRange && Number(hour) >= 1 && Number(hour) <= 12),
        );
      }),
    );
  });

  it("requires the day of the week to match the date", async () => {
    await assert(
      property(wallClocks, nat(6), (date, weekday) => {
        const text = `${format(date, "YYYY-MM-DD")} ${weekday}`;
        expect(Number.isNaN(parseDate(text, "YYYY-MM-DD d").getTime())).toBe(
          weekday !== date.getDay(),
        );
      }),
    );
  });

  it("matches escaped text literally and nothing else", async () => {
    await assert(
      property(
        stringArbitrary({ unit: "binary", minLength: 1 }).filter(
          (text) => !/[[\]]/.test(text),
        ),
        stringArbitrary({ unit: "binary" }),
        (escaped, other) => {
          expect(parseDate(escaped, `[${escaped}]`)).toEqual(
            new Date(1970, 0, 1),
          );
          expect(Number.isNaN(parseDate(other, `[${escaped}]`).getTime())).toBe(
            other !== escaped,
          );
        },
      ),
    );
  });
});
