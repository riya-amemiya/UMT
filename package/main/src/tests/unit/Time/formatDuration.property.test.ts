import {
  assert,
  double,
  integer,
  maxSafeInteger,
  oneof,
  property,
} from "fast-check";

import { OneDayMs, OneHourMs, OneMinuteMs, OneSecondMs } from "@/Consts/clock";
import { formatDuration } from "@/Time/formatDuration";

describe("formatDuration properties", () => {
  const durations = oneof(
    maxSafeInteger(),
    integer({ min: -2 * OneDayMs, max: 2 * OneDayMs }),
    integer({ min: -2 * OneMinuteMs, max: 2 * OneMinuteMs }),
  );
  const unitLengths: Record<string, number> = {
    d: OneDayMs,
    h: OneHourMs,
    m: OneMinuteMs,
    s: OneSecondMs,
    ms: 1,
  };
  const parts = (text: string): [value: number, unit: string][] =>
    text
      .replace("-", "")
      .split(" ")
      .map((part) => [
        Number.parseInt(part, 10),
        part.replaceAll(/[0-9]/g, ""),
      ]);

  it("adds up to the duration, with the sign in front", async () => {
    await assert(
      property(durations, (duration) => {
        const text = formatDuration(duration);
        const total = parts(text).reduce(
          (sum, [value, unit]) => sum + value * unitLengths[unit],
          0,
        );
        expect(total).toBe(Math.abs(duration));
        expect(text.startsWith("-")).toBe(duration < 0);
      }),
    );
  });

  it("lists nonzero values in descending units, each below the next unit", async () => {
    await assert(
      property(
        durations.filter((duration) => duration !== 0),
        (duration) => {
          const listed = parts(formatDuration(duration));
          const order = Object.keys(unitLengths);
          const positions = listed.map(([, unit]) => order.indexOf(unit));
          expect(positions).toEqual(
            [...new Set(positions)].toSorted((left, right) => left - right),
          );
          for (const [value, unit] of listed) {
            expect(value).toBeGreaterThan(0);
            expect(value * unitLengths[unit]).toBeLessThan(
              unitLengths[order[order.indexOf(unit) - 1]] ??
                Number.POSITIVE_INFINITY,
            );
          }
        },
      ),
    );
  });

  it("truncates fractional milliseconds toward zero", async () => {
    await assert(
      property(double({ min: -1e12, max: 1e12, noNaN: true }), (duration) => {
        expect(formatDuration(duration)).toBe(
          formatDuration(Math.trunc(duration)),
        );
      }),
    );
  });

  it("differs from the opposite duration only by the leading minus", async () => {
    await assert(
      property(
        durations.filter((duration) => duration > 0),
        (duration) => {
          expect(formatDuration(-duration)).toBe(
            `-${formatDuration(duration)}`,
          );
        },
      ),
    );
  });
});
