import type { HoursTypeInt } from "$/clock/hoursTypeInt";
import type { DayTypeInt } from "$/date/dayTypeInt";
import type { MonTypeInt } from "$/date/monTypeInt";
import { now } from "@/Date/now";

/**
Get the day of the week
@param properties Object containing year, month, and day
@param timeDifference Time difference from UTC in hours (default: 9)
@returns A number representing the day of the week (0 = Sunday, 6 = Saturday)
@example dayOfWeek({ year: 2000, mon: 1, day: 1 });
*/
export const dayOfWeek = <T extends MonTypeInt>(
  properties?: {
    year?: number;
    mon?: T;
    day?: DayTypeInt<T>;
  },
  timeDifference: HoursTypeInt = 9,
) => {
  const nowTime = now(timeDifference);
  return properties
    ? new Date(
        Date.UTC(
          properties.year ?? nowTime.getUTCFullYear(),
          (properties.mon ?? nowTime.getUTCMonth() + 1) - 1,
          properties.day ?? nowTime.getUTCDate(),
        ),
      ).getUTCDay()
    : nowTime.getUTCDay();
};
