import type { HoursTypeInt } from "$/clock/hoursTypeInt";
import type { DayTypeInt } from "$/date/dayTypeInt";
import type { MonTypeInt } from "$/date/monTypeInt";
import { now } from "@/Date/now";
/**
Calculate age based on birthdate
@param  {number} year - Birth year
@param  {number} mon - Birth month (1-12)
@param  {number} day - Birth day
@param  {number} [timeDifference=9] - Time difference from UTC in hours
@returns {number} Age in years
@example birthday(2000, 1, 1); // Returns age of someone born on Jan 1, 2000
*/
export const birthday = <T extends MonTypeInt>(
  year: number,
  mon: T,
  day: DayTypeInt<T>,
  timeDifference: HoursTypeInt = 9,
) => {
  const birthdayDate = new Date(Date.UTC(year, mon - 1, day));
  const nowTime = now(timeDifference);
  const currentYear = nowTime.getUTCFullYear();
  const birthYear = birthdayDate.getUTCFullYear();

  // Calculate base age
  let age = currentYear - birthYear;

  // Check if birthday hasn't occurred this year yet
  const thisYearBirthday = Date.UTC(
    currentYear,
    birthdayDate.getUTCMonth(),
    birthdayDate.getUTCDate(),
  );
  if (nowTime.getTime() < thisYearBirthday) {
    age -= 1;
  }

  // Handle future birthdays (should return 0 or non-negative)
  return Math.max(age, 0);
};
