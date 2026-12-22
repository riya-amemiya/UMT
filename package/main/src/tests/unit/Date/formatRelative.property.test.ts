import {
  assert,
  constantFrom,
  date as dateArbitrary,
  integer,
  nat,
  oneof,
  property,
} from "fast-check";

import {
  OneDayMs,
  OneHourMs,
  OneMinuteMs,
  OneMonthMs,
  OneSecondMs,
  OneWeekMs,
  OneYearMs,
} from "@/Consts/clock";
import { formatRelative } from "@/Date/formatRelative";

describe("formatRelative properties", () => {
  const locales = constantFrom("en", "ja", "de", "fr", "ko", "ar", undefined);
  const bases = dateArbitrary({
    min: new Date("0500-01-01T00:00:00Z"),
    max: new Date("9000-01-01T00:00:00Z"),
    noInvalidDate: true,
  });
  const units = [
    ["second", OneSecondMs],
    ["minute", OneMinuteMs],
    ["hour", OneHourMs],
    ["day", OneDayMs],
    ["week", OneWeekMs],
    ["month", OneMonthMs],
    ["year", OneYearMs],
  ] as const;
  const distances = oneof(
    integer({ min: -2 * OneMinuteMs, max: 2 * OneMinuteMs }),
    integer({ min: -2 * OneWeekMs, max: 2 * OneWeekMs }),
    integer({ min: -400 * OneYearMs, max: 400 * OneYearMs }),
  );

  it("names whole multiples of the largest unit that fits", async () => {
    await assert(
      property(
        bases,
        nat(units.length - 1),
        nat(400),
        constantFrom(1, -1),
        locales,
        (base, index, seed, sign, locale) => {
          const [unit, length] = units[index];
          const next = units.at(index + 1)?.[1] ?? Number.POSITIVE_INFINITY;
          const count =
            1 + (seed % Math.min(400, Math.ceil(next / length) - 1));
          expect(
            formatRelative(
              new Date(base.getTime() + sign * count * length),
              base,
              locale,
            ),
          ).toBe(
            new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
              sign * count,
              unit,
            ),
          );
        },
      ),
    );
  });

  it("rounds to a neighbouring whole number of the largest unit that fits", async () => {
    await assert(
      property(bases, distances, locales, (base, distance, locale) => {
        const [unit, length] = units.findLast(
          ([, size]) => size <= Math.abs(distance),
        ) ?? ["second", Number.POSITIVE_INFINITY];
        const formatter = new Intl.RelativeTimeFormat(locale, {
          numeric: "auto",
        });
        const candidates = [
          Math.floor(distance / length),
          Math.ceil(distance / length),
        ].filter((value) => Math.abs(value - distance / length) <= 0.5);
        expect(
          candidates.map((value) => formatter.format(value + 0, unit)),
        ).toContain(
          formatRelative(new Date(base.getTime() + distance), base, locale),
        );
      }),
    );
  });

  it("depends only on the distance between the dates", async () => {
    await assert(
      property(
        bases,
        bases,
        distances,
        locales,
        (base, other, distance, locale) => {
          expect(
            formatRelative(new Date(base.getTime() + distance), base, locale),
          ).toBe(
            formatRelative(new Date(other.getTime() + distance), other, locale),
          );
        },
      ),
    );
  });

  it("measures from the current time by default", async () => {
    await assert(
      property(
        integer({ min: 1, max: 50 }),
        constantFrom(1, -1),
        locales,
        (years, sign, locale) => {
          // A quarter of a year away from the rounding boundary, so the time that
          // passes during the call does not matter.
          const date = new Date(Date.now() + sign * (years + 0.25) * OneYearMs);
          expect(formatRelative(date, undefined, locale)).toBe(
            new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
              sign * years,
              "year",
            ),
          );
        },
      ),
    );
  });
});
