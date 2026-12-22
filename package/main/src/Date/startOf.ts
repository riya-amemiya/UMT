import { OneHourMs, OneMinuteMs, OneSecondMs } from "@/Consts/clock";

export type DateBoundaryUnit =
  "second" | "minute" | "hour" | "day" | "week" | "month" | "quarter" | "year";

// When a clock is turned back, some local times occur twice and the Date setters
// pick the first pass. This moves `start` to the pass that `date` is in. An hour
// that is only prolonged, by a change of less than an hour, has one start.
const inPassOf = (date: Date, start: Date, unitMs: number): Date => {
  const elapsed = date.getTime() - start.getTime();
  // Stryker disable next-line ConditionalExpression,BlockStatement: only skips the check for a second pass
  if (elapsed < unitMs) {
    return start;
  }
  const later = new Date(date.getTime() - (elapsed % unitMs));
  return later.getHours() === start.getHours() &&
    later.getMinutes() === start.getMinutes()
    ? later
    : start;
};

/**
Returns a new Date set to the start of the given unit.
Week start is Sunday (day 0).
An hour that occurs twice when a clock is turned back counts as two hours.

@param {Date} date - Base date
@param {DateBoundaryUnit} unit - Boundary unit
@returns {Date} A new Date at the start of the specified unit
@example
startOf(new Date("2025-04-15T10:30:00"), "day"); // 2025-04-15T00:00:00
startOf(new Date("2025-04-15"), "month"); // 2025-04-01T00:00:00
*/
export const startOf = (date: Date, unit: DateBoundaryUnit): Date => {
  const result = new Date(date);
  switch (unit) {
    case "second": {
      result.setMilliseconds(0);
      return inPassOf(date, result, OneSecondMs);
    }
    case "minute": {
      result.setSeconds(0, 0);
      return inPassOf(date, result, OneMinuteMs);
    }
    case "hour": {
      result.setMinutes(0, 0, 0);
      return inPassOf(date, result, OneHourMs);
    }
    case "day": {
      result.setHours(0, 0, 0, 0);
      return result;
    }
    case "week": {
      const dayOfWeek = result.getDay();
      result.setDate(result.getDate() - dayOfWeek);
      result.setHours(0, 0, 0, 0);
      return result;
    }
    case "month": {
      result.setDate(1);
      result.setHours(0, 0, 0, 0);
      return result;
    }
    case "quarter": {
      const quarterStartMonth = Math.floor(result.getMonth() / 3) * 3;
      result.setMonth(quarterStartMonth, 1);
      result.setHours(0, 0, 0, 0);
      return result;
    }
    case "year": {
      result.setMonth(0, 1);
      result.setHours(0, 0, 0, 0);
      return result;
    }
    default: {
      return result;
    }
  }
};
