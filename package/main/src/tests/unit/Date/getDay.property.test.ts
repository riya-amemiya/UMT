import {
  assert,
  constantFrom,
  double,
  integer,
  nat,
  property,
} from "fast-check";

import { getDay } from "@/Date/getDay";

describe("getDay properties", () => {
  const languages = constantFrom("de", "ko", "en", "ja", "fr");

  it("matches the short weekday names of Intl", async () => {
    await assert(
      property(nat(6), languages, (day, language) => {
        // 2012-01-01 was a Sunday.
        const name = new Date(Date.UTC(2012, 0, 1 + day)).toLocaleDateString(
          language,
          { weekday: "short", timeZone: "UTC" },
        );
        expect(getDay(day, language).toLowerCase()).toBe(
          name.replace(".", "").toLowerCase(),
        );
      }),
    );
  });

  it("falls back to Sunday for anything that is not a weekday number", async () => {
    await assert(
      property(
        double().filter((day) => ![0, 1, 2, 3, 4, 5, 6].includes(day)),
        languages,
        (day, language) => {
          expect(getDay(day, language)).toBe(getDay(0, language));
        },
      ),
    );
  });

  it("uses Japanese by default", async () => {
    await assert(
      property(integer(), (day) => {
        expect(getDay(day)).toBe(getDay(day, "ja"));
      }),
    );
  });
});
