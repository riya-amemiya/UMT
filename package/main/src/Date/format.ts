import { getTimezoneOffsetString } from "@/Date/getTimezoneOffsetString";
import { padStart } from "@/String/padStart";

/**
Converts a date to a string according to the specified format pattern.
@param {Date} date - The date object to format
@param {string} formatString - The format pattern string (default: "YYYY-MM-DDTHH:mm:ssZ")
@return {string} - The formatted date string
@example
format(new Date('2025-04-04'), 'YYYY-MM-DD') // Returns "2025-04-04"
format(new Date('2025-04-04T15:30:00'), 'HH:mm') // Returns "15:30"
format(new Date('2025-04-04'), 'MM/DD/YYYY') // Returns "04/04/2025"

Available format tokens:
- YYYY: Full year with at least four digits (e.g., 2025, 0005, -0005)
- YY: Last two digits of the year (e.g., 25, 05), without a sign
- MM: Month with leading zero (01-12)
- M: Month without leading zero (1-12)
- DD: Day with leading zero (01-31)
- D: Day without leading zero (1-31)
- d: Day of week (0-6)
- HH: Hours with leading zero (00-23)
- H: Hours without leading zero (0-23)
- hh: Hours (12-hour) with leading zero (01-12)
- h: Hours (12-hour) without leading zero (1-12)
- mm: Minutes with leading zero (00-59)
- m: Minutes without leading zero (0-59)
- ss: Seconds with leading zero (00-59)
- s: Seconds without leading zero (0-59)
- SSS: Milliseconds with leading zeros (000-999)
- A: AM/PM
- a: am/pm
- Z: Timezone offset (+09:00)
- ZZ: Timezone offset without colon (+0900)

A longer run is split from the left into the longest tokens, as in `parseDate`:
"dd" is "d" twice. A letter that is left over, such as a single "Y", is copied.
*/
export const format = (
  date: Date,
  formatString = "YYYY-MM-DDTHH:mm:ssZ",
): string => {
  if (!(date instanceof Date)) {
    throw new TypeError("Invalid Date in format");
  }

  return formatString.replaceAll(
    /\[([^[\]]+)]|(YYYY|YY|M{1,2}|D{1,2}|d|H{1,2}|h{1,2}|a|A|m{1,2}|s{1,2}|Z{1,2}|SSS)/g,
    (_match, escaped: string | undefined, token: string) => {
      if (escaped !== undefined) {
        return escaped;
      }
      if (token === "YY") {
        return padStart(String(Math.abs(date.getFullYear())), 4, "0").slice(-2);
      }
      if (token === "YYYY") {
        const year = date.getFullYear();
        const yearDigits = padStart(String(Math.abs(year)), 4, "0");
        return year < 0 ? `-${yearDigits}` : yearDigits;
      }
      if (token === "M") {
        return String(date.getMonth() + 1);
      }
      if (token === "MM") {
        return padStart(String(date.getMonth() + 1), 2, "0");
      }
      if (token === "D") {
        return String(date.getDate());
      }
      if (token === "DD") {
        return padStart(String(date.getDate()), 2, "0");
      }
      if (token === "d") {
        return String(date.getDay());
      }
      if (token === "H") {
        return String(date.getHours());
      }
      if (token === "HH") {
        return padStart(String(date.getHours()), 2, "0");
      }
      if (token === "h") {
        return String(date.getHours() % 12 || 12);
      }
      if (token === "hh") {
        return padStart(String(date.getHours() % 12 || 12), 2, "0");
      }
      if (token === "a") {
        return date.getHours() < 12 ? "am" : "pm";
      }
      if (token === "A") {
        return date.getHours() < 12 ? "AM" : "PM";
      }
      if (token === "m") {
        return String(date.getMinutes());
      }
      if (token === "mm") {
        return padStart(String(date.getMinutes()), 2, "0");
      }
      if (token === "s") {
        return String(date.getSeconds());
      }
      if (token === "ss") {
        return padStart(String(date.getSeconds()), 2, "0");
      }
      if (token === "SSS") {
        return padStart(String(date.getMilliseconds()), 3, "0");
      }
      if (token === "Z") {
        return getTimezoneOffsetString(date);
      }
      return getTimezoneOffsetString(date).replace(":", "");
    },
  );
};
