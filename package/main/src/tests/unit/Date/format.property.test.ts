import {
  anything,
  array,
  assert,
  constantFrom,
  date as dateArbitrary,
  integer,
  property,
  string as stringArbitrary,
} from "fast-check";

import { format } from "@/Date/format";

describe("format properties", () => {
  // Zones with an offset that is not a whole minute ended in 1972.
  const dates = dateArbitrary({
    min: new Date("1973-01-01T00:00:00Z"),
    max: new Date("9999-12-30T00:00:00Z"),
    noInvalidDate: true,
  });
  const tokens = constantFrom(
    "YYYY",
    "YY",
    "MM",
    "M",
    "DD",
    "D",
    "d",
    "HH",
    "H",
    "hh",
    "h",
    "mm",
    "m",
    "ss",
    "s",
    "SSS",
    "A",
    "a",
    "Z",
    "ZZ",
  );
  const wallClock = (date: Date): Date =>
    new Date(
      Date.UTC(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        date.getHours(),
        date.getMinutes(),
        date.getSeconds(),
        date.getMilliseconds(),
      ),
    );

  it("produces an ISO 8601 string of the same second by default", async () => {
    await assert(
      property(dates, (date) => {
        const lost = date.getTime() - new Date(format(date)).getTime();
        expect(lost).toBe(date.getMilliseconds());
      }),
    );
  });

  it("matches toISOString of the wall clock for the padded tokens", async () => {
    await assert(
      property(dates, (date) => {
        expect(`${format(date, "YYYY-MM-DDTHH:mm:ss.SSS")}Z`).toBe(
          wallClock(date).toISOString(),
        );
      }),
    );
  });

  it("writes the year with a sign and at least four digits", async () => {
    await assert(
      property(integer({ min: -200_000, max: 200_000 }), (year) => {
        const date = new Date(2000, 0, 1);
        date.setFullYear(year);
        const text = format(date, "YYYY");
        expect(text).toMatch(/^-?\d{4,}$/);
        expect(Number(text)).toBe(year);
        expect(format(date, "YY")).toBe(text.slice(-2));
      }),
      { examples: [[-5], [5]] },
    );
  });

  it("drops the leading zeros in the short tokens", async () => {
    await assert(
      property(dates, (date) => {
        expect(format(date, "M D H h m s").split(" ")).toEqual(
          format(date, "MM DD HH hh mm ss")
            .split(" ")
            .map((field) => String(Number(field))),
        );
        expect(format(date, "YY")).toBe(format(date, "YYYY").slice(2));
        expect(format(date, "ZZ")).toBe(format(date, "Z").replace(":", ""));
      }),
    );
  });

  it("splits the 24-hour clock into a 12-hour clock and a meridiem", async () => {
    await assert(
      property(dates, (date) => {
        const [hour, upper, lower] = format(date, "hh A a").split(" ");
        expect(upper).toMatch(/^[AP]M$/);
        expect(lower).toBe(upper.toLowerCase());
        expect(Number(hour)).toBeGreaterThanOrEqual(1);
        expect(Number(hour)).toBeLessThanOrEqual(12);
        expect((Number(hour) % 12) + (upper === "PM" ? 12 : 0)).toBe(
          Number(format(date, "HH")),
        );
      }),
    );
  });

  it("gives the day of the week of the local calendar date", async () => {
    await assert(
      property(dates, (date) => {
        expect(format(date, "d")).toBe(String(wallClock(date).getUTCDay()));
      }),
    );
  });

  it("replaces each token of a pattern independently", async () => {
    await assert(
      property(dates, array(tokens), (date, pattern) => {
        expect(format(date, pattern.join(" "))).toBe(
          pattern.map((token) => format(date, token)).join(" "),
        );
      }),
    );
  });

  it("copies bracketed text and characters that are not tokens", async () => {
    await assert(
      property(
        dates,
        stringArbitrary({ unit: "binary", minLength: 1 }).filter(
          (text) => !text.includes("]"),
        ),
        stringArbitrary({ unit: "binary" }).filter(
          (text) => !/[YMDdHhAamsSZ[]/.test(text),
        ),
        (date, escaped, literal) => {
          expect(format(date, `[${escaped}]${literal}YYYY`)).toBe(
            escaped + literal + format(date, "YYYY"),
          );
        },
      ),
    );
  });

  it("throws a TypeError for anything that is not a Date", async () => {
    await assert(
      property(anything(), (value) => {
        expect(() => format(value as Date)).toThrow(TypeError);
      }),
    );
  });
});
