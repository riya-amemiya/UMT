import type { UnixTimeUnit } from "./unixTimeUnit";

/**
Creates a Date from a Unix timestamp.
Default unit is seconds.

@param {number} value - Timestamp value
@param {UnixTimeUnit} [unit="s"] - Seconds or milliseconds
@returns {Date} Date for the given epoch offset
@example
fromUnix(0).getTime(); // 0
fromUnix(1_700_000_000_123, "ms").getTime(); // 1700000000123
*/
export const fromUnix = (value: number, unit?: UnixTimeUnit): Date =>
  new Date(unit === "ms" ? value : value * 1000);
