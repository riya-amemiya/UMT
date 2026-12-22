import { OneHourMs, OneMinuteMs, OneSecondMs } from "@/Consts/clock";

import type { DateBoundaryUnit } from "./startOf";

// When a clock is turned back, some local times occur twice and the Date setters
// pick the first pass, which is before a `date` in the second one.
const inPassOf = (date: Date, end: Date, unitMs: number): Date => {
  const time = date.getTime();
  // Stryker disable next-line EqualityOperator: an end that equals the date stays the same
  if (end.getTime() < time) {
    const sinceHour =
      date.getMinutes() * OneMinuteMs +
      date.getSeconds() * OneSecondMs +
      date.getMilliseconds();
    end.setTime(time - (sinceHour % unitMs) + unitMs - 1);
  }
  return end;
};

// The clock can skip or repeat 23:59:59.999 when it changes around midnight, so
// the end is the last millisecond before the day that is `days` days later.
const beforeMidnight = (date: Date, days: number): Date => {
  date.setHours(24 * days, 0, 0, 0);
  date.setTime(date.getTime() - 1);
  return date;
};

/**
Returns a new Date set to the end of the given unit.
Week ends on Saturday at 23:59:59.999.
An hour that occurs twice when a clock is turned back counts as two hours.

@param {Date} date - Base date
@param {DateBoundaryUnit} unit - Boundary unit
@returns {Date} A new Date at the end of the specified unit
@example
endOf(new Date("2025-04-15T10:30:00"), "day"); // 2025-04-15T23:59:59.999
endOf(new Date("2025-04-15"), "month"); // 2025-04-30T23:59:59.999
*/
export const endOf = (date: Date, unit: DateBoundaryUnit): Date => {
  const result = new Date(date);
  switch (unit) {
    case "second": {
      result.setMilliseconds(999);
      return inPassOf(date, result, OneSecondMs);
    }
    case "minute": {
      result.setSeconds(59, 999);
      return inPassOf(date, result, OneMinuteMs);
    }
    case "hour": {
      result.setMinutes(59, 59, 999);
      return inPassOf(date, result, OneHourMs);
    }
    case "day": {
      return beforeMidnight(result, 1);
    }
    case "week": {
      return beforeMidnight(result, 7 - result.getDay());
    }
    case "month": {
      result.setMonth(result.getMonth() + 1, 1);
      return beforeMidnight(result, 0);
    }
    case "quarter": {
      const quarterStartMonth = Math.floor(result.getMonth() / 3) * 3;
      result.setMonth(quarterStartMonth + 3, 1);
      return beforeMidnight(result, 0);
    }
    case "year": {
      result.setMonth(12, 1);
      return beforeMidnight(result, 0);
    }
    default: {
      return result;
    }
  }
};
