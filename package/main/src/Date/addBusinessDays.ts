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
    const inRange =
      step > 0 ? key > fromKey && key <= toKey : key < fromKey && key >= toKey;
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
  const step = amount > 0 ? 1 : -1;
  let remaining = Math.abs(amount);
  const fullWeeks = Math.trunc(remaining / 5);

  if (fullWeeks !== 0 || holidays.length === 0) {
    if (fullWeeks !== 0) {
      result.setDate(result.getDate() + step * fullWeeks * 7);
      remaining -= fullWeeks * 5;
      if (remaining === 0) {
        const landed = result.getDay();
        if (landed === 0 || landed === 6) {
          let adjust: number;
          if (step > 0) {
            adjust = landed === 0 ? -2 : -1;
          } else {
            adjust = landed === 6 ? 2 : 1;
          }
          result.setDate(result.getDate() + adjust);
        }
      }
    }
    while (remaining > 0) {
      result.setDate(result.getDate() + step);
      const day = result.getDay();
      if (day !== 0 && day !== 6) {
        remaining -= 1;
      }
    }
    if (holidays.length === 0) {
      return result;
    }
    remaining = countWeekdayHolidays(date, result, holidays, step);
  }

  while (remaining > 0) {
    result.setDate(result.getDate() + step);
    if (isBusinessDay(result, holidays)) {
      remaining -= 1;
    }
  }
  return result;
};
