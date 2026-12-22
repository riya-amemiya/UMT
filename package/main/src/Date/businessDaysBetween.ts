import { OneDayMs } from "@/Consts/clock";
import { isWeekend } from "@/Date/isWeekend";
import { startOf } from "@/Date/startOf";

const calendarDayKey = (date: Date): number =>
  date.getFullYear() * 10_000 + date.getMonth() * 100 + date.getDate();

/**
Counts business days from `start` to `end`, using the same definition as
`isBusinessDay` (weekdays that are not listed holidays).
Days are compared by local calendar date; the time of day is ignored.
The start day is excluded and the end day is included, so the result is the
inverse of `addBusinessDays`: when `end` is a business day,
`addBusinessDays(start, businessDaysBetween(start, end, holidays), holidays)`
lands on the calendar day of `end`.
When `end` is before `start`, the result is negative (the start day is still
excluded and the end day is still included).

@param {Date} start - Start date (excluded)
@param {Date} end - End date (included)
@param {Date[]} [holidays=[]] - Optional holiday dates
@returns {number} Signed number of business days between the dates
@example
businessDaysBetween(new Date(2025, 3, 18), new Date(2025, 3, 21)); // 1 (Fri -> Mon)
businessDaysBetween(new Date(2025, 3, 21), new Date(2025, 3, 25)); // 4 (Mon -> Fri)
businessDaysBetween(new Date(2025, 3, 21), new Date(2025, 3, 18)); // -1
*/
export const businessDaysBetween = (
  start: Date,
  end: Date,
  holidays: Date[] = [],
): number => {
  const from = startOf(start, "day");
  const to = startOf(end, "day");
  const days = Math.round((to.getTime() - from.getTime()) / OneDayMs);
  // Stryker disable next-line ConditionalExpression,BlockStatement: only skips the walk over the holidays
  if (days === 0) {
    return 0;
  }
  const step = Math.sign(days);
  const absDays = Math.abs(days);
  let weekdays = Math.trunc(absDays / 7) * 5;
  const remaining = absDays % 7;
  const fromDay = from.getDay();
  for (let offset = 1; offset <= remaining; offset++) {
    const weekday = (fromDay + step * offset + 7) % 7;
    if (weekday !== 0 && weekday !== 6) {
      weekdays++;
    }
  }

  // Stryker disable next-line ConditionalExpression,BlockStatement: only avoids an empty Set
  if (holidays.length === 0) {
    return step * weekdays + 0;
  }

  const fromKey = calendarDayKey(from);
  const toKey = calendarDayKey(to);
  const seen = new Set<number>();
  for (const holiday of holidays) {
    const key = calendarDayKey(holiday);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    const inRange = step * (key - fromKey) > 0 && step * (toKey - key) >= 0;
    if (inRange && !isWeekend(holiday)) {
      weekdays--;
    }
  }

  return step * weekdays + 0;
};
