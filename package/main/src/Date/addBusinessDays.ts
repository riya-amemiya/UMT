import { OneDayMs } from "@/Consts/clock";

import { isBusinessDay } from "./isBusinessDay";
import { isWeekend } from "./isWeekend";

const calendarDayKey = (date: Date): number =>
  date.getFullYear() * 10_000 + date.getMonth() * 100 + date.getDate();

const countWeekdayHolidays = (
  start: Date,
  end: Date,
  holidays: Date[],
  step: number,
): number => {
  const fromKey = calendarDayKey(start);
  const toKey = calendarDayKey(end);
  const seen = new Set<number>();
  let count = 0;
  for (const holiday of holidays) {
    const key = calendarDayKey(holiday);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    const inRange = step * (key - fromKey) > 0 && step * (toKey - key) >= 0;
    if (inRange && !isWeekend(holiday)) {
      count++;
    }
  }
  return count;
};

/**
Adds business days to a date, skipping weekends and holidays.
The starting date is not counted. A zero amount returns a clone.

@param {Date} date - Base date
@param {number} amount - Business days to add (may be negative)
@param {Date[]} [holidays=[]] - Optional holiday dates
@returns {Date} A new Date after walking `amount` business days
@example
addBusinessDays(new Date(2025, 3, 18), 1); // 2025-04-21 (Monday)
addBusinessDays(new Date(2025, 3, 21), -1); // 2025-04-18 (Friday)
*/
export const addBusinessDays = (
  date: Date,
  amount: number,
  holidays: Date[] = [],
): Date => {
  const result = new Date(date);
  if (amount === 0) {
    return result;
  }
  const step = Math.sign(amount);
  const total = Math.abs(amount);
  // At least one day is left to walk, so that the walk ends on a weekday.
  const fullWeeks = Math.floor((total - 1) / 5);
  let remaining = total - fullWeeks * 5;
  let offset = step * fullWeeks * 7;
  let weekday = date.getDay();
  while (remaining > 0) {
    offset += step;
    weekday = (weekday + step + 7) % 7;
    if (weekday !== 0 && weekday !== 6) {
      remaining -= 1;
    }
  }

  // Every move starts from `date`, because the clock changes of a day on the way
  // can change the time of day.
  const startDay = date.getDate();
  result.setDate(startDay + offset);
  let previous = result.getTime();
  const elapsedDays = (previous - date.getTime()) / OneDayMs;
  // The local calendar skipped a day on the way, as Samoa did with 2011-12-30.
  const isDaySkipped =
    // Stryker disable next-line EqualityOperator: clock changes are far from half a day
    Math.abs(elapsedDays - offset) > 0.5 || isWeekend(result);
  if (
    isDaySkipped ||
    // Stryker disable next-line ConditionalExpression,EqualityOperator,LogicalOperator: walking a few days only is faster than reading all holidays
    (total < 5 && holidays.length > 0)
  ) {
    offset = 0;
    previous = date.getTime();
    remaining = total;
  } else {
    // Stryker disable next-line ConditionalExpression,BlockStatement: only avoids an empty Set
    if (holidays.length === 0) {
      return result;
    }
    remaining = countWeekdayHolidays(date, result, holidays, step);
  }

  while (remaining > 0) {
    offset += step;
    result.setTime(date.getTime());
    result.setDate(startDay + offset);
    // Going back to a day that does not exist gives the day after it again.
    if (result.getTime() !== previous && isBusinessDay(result, holidays)) {
      remaining -= 1;
    }
    previous = result.getTime();
  }
  return result;
};
