import { OneDayMs, OneMinuteMs } from "@/Consts/clock";
import { isBusinessDay } from "@/Date/isBusinessDay";
import { isWeekend } from "@/Date/isWeekend";

const OneDayMinutes = OneDayMs / OneMinuteMs;

const calendarDayKey = (date: Date): number =>
  date.getFullYear() * 10_000 + date.getMonth() * 100 + date.getDate();

// Days since 1970-01-01 in the calendar, whether or not each of them existed in
// the local time zone.
const toDayNumber = (date: Date): number =>
  new Date(0).setUTCFullYear(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ) / OneDayMs;

const countDayByDay = (
  start: Date,
  days: number,
  step: number,
  holidays: Date[],
): number => {
  let count = 0;
  let previous = start.getTime();
  for (let distance = 1; distance <= Math.abs(days); distance++) {
    const day = new Date(start);
    day.setDate(start.getDate() + step * distance);
    // A day that does not exist gives the day after it, which counts once.
    if (day.getTime() !== previous && isBusinessDay(day, holidays)) {
      count++;
    }
    previous = day.getTime();
  }
  return count;
};

/**
Counts business days from `start` to `end`, using the same definition as
`isBusinessDay` (weekdays that are not listed holidays).
Days are compared by local calendar date; the time of day is ignored.
A day that the local time zone skipped does not count.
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
  const days = toDayNumber(end) - toDayNumber(start);
  // Stryker disable next-line ConditionalExpression,BlockStatement: only skips the walk over the holidays
  if (days === 0) {
    return 0;
  }
  const step = Math.sign(days);
  const offsetChange = end.getTimezoneOffset() - start.getTimezoneOffset();
  // The local calendar skipped a day on the way, as Samoa did with 2011-12-30,
  // or repeated one.
  // Stryker disable next-line ConditionalExpression,EqualityOperator: only faster than walking, other changes are far from half a day
  if (Math.abs(offsetChange) > OneDayMinutes / 2) {
    return step * countDayByDay(start, days, step, holidays) + 0;
  }
  const absDays = Math.abs(days);
  let weekdays = Math.trunc(absDays / 7) * 5;
  const remaining = absDays % 7;
  const startDay = start.getDay();
  for (let offset = 1; offset <= remaining; offset++) {
    const weekday = (startDay + step * offset + 7) % 7;
    if (weekday !== 0 && weekday !== 6) {
      weekdays++;
    }
  }

  // Stryker disable next-line ConditionalExpression,BlockStatement: only avoids an empty Set
  if (holidays.length === 0) {
    return step * weekdays + 0;
  }

  const fromKey = calendarDayKey(start);
  const toKey = calendarDayKey(end);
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
