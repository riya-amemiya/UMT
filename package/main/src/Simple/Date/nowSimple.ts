import type { HoursType } from "$/clock/hoursType";
import type { HoursTypeInt } from "$/clock/hoursTypeInt";
import { now } from "@/Date/now";
import { isNumber } from "@/Validate/isNumber";
/**
Get current date and time
@param timeDifference - Time zone difference in hours (default: 9)
@returns Current Date object
@example nowSimple(); // 2021-01-01T00:00:00.000Z
*/
export const nowSimple = (timeDifference: HoursTypeInt | HoursType = 9) => {
  // Without this branch only the result for NaN changes, which is not promised.
  // Stryker disable next-line ConditionalExpression,StringLiteral,BlockStatement
  if (typeof timeDifference === "number") {
    return now(timeDifference);
  }
  return isNumber(timeDifference)
    ? now(Number(timeDifference) as HoursTypeInt)
    : now();
};
