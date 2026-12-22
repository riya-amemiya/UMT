import type { TimeUnit } from "$/time/timeUnit";
import type { TimeUnitShort } from "$/time/timeUnitShort";
import { OneHourMs, OneMinuteMs, OneSecondMs } from "@/Consts/clock";
import { division, multiplication } from "@/Math";
import { normalizeTimeUnit } from "@/Time/normalizeTimeUnit";

/**
Defines conversion rates between time units
*/
const conversionRates: Record<TimeUnit, number> = {
  milliseconds: 1,
  seconds: OneSecondMs,
  minutes: OneMinuteMs,
  hours: OneHourMs,
};

/**
Converts time between different units
@param value Value to convert (string or number). A string is read up to the
end of its leading number.
@param fromUnit Source time unit
@param toUnit Target time unit
@returns Converted value (number)
@throws {TypeError} If the value is NaN or a string that starts with no number
*/
export const convertTime = (
  value: string | number,
  fromUnit: TimeUnit | TimeUnitShort,
  toUnit: TimeUnit | TimeUnitShort,
): number => {
  const numericValue =
    typeof value === "string" ? Number.parseFloat(value) : value;
  if (Number.isNaN(numericValue)) {
    throw new TypeError("Invalid value in convertTime");
  }
  const normalizedFromUnit = normalizeTimeUnit(fromUnit, "long");
  const normalizedToUnit = normalizeTimeUnit(toUnit, "long");
  const milliseconds = multiplication(
    numericValue,
    conversionRates[normalizedFromUnit],
  );
  return division(milliseconds, conversionRates[normalizedToUnit]);
};
