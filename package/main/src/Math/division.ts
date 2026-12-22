import { getCoefficient } from "./helpers/getCoefficient";
import { getDecimalScale } from "./helpers/getDecimalScale";
import { parseDecimal } from "./helpers/parseDecimal";

const EXTRA_DIGITS = 60;
const EXTRA_DIGITS_FACTOR = 10n ** BigInt(EXTRA_DIGITS);

/**
Divides the decimal strings of two numbers by long division. The quotient keeps
far more digits than a double holds, so only the final conversion rounds.
*/
const divideDecimals = (x: number, y: number): number => {
  const [xCoefficient, xExponent] = parseDecimal(x);
  const [yCoefficient, yExponent] = parseDecimal(y);
  const digits = (xCoefficient * EXTRA_DIGITS_FACTOR) / yCoefficient;
  return Number(`${digits}e${xExponent - yExponent - EXTRA_DIGITS}`);
};

const divideInexact = (x: number, y: number): number =>
  Number.isFinite(x) && Number.isFinite(y) ? divideDecimals(x, y) : x / y;

/**
Performs division without floating point errors
@param  {number} x Dividend
@param  {number} y Divisor
@param  {boolean} [isFloor=true] If true, returns quotient; if false, returns [quotient, remainder]
@returns {number | number[]} Division result
@example division(0.1, 0.2); // 0.5
@example division(10, 3, false); // [3, 1]
*/
export const division = <T extends boolean = true>(
  x: number,
  y: number,
  isFloor: T = true as T,
): T extends true ? number : number[] => {
  if (y === 0) {
    // biome-ignore lint/suspicious/noExplicitAny: ignore
    return isFloor ? (Number.NaN as any) : ([Number.NaN, Number.NaN] as any);
  }

  // Stryker disable next-line ConditionalExpression,BlockStatement: only skips the decimal conversion
  if (isFloor && Number.isInteger(x) && Number.isInteger(y)) {
    // biome-ignore lint/suspicious/noExplicitAny: ignore
    return (x / y) as any;
  }

  // Stryker disable next-line ArithmeticOperator: dividing by 1 or -1 equals multiplying
  const sign = Math.sign(x) * Math.sign(y);
  const absX = Math.abs(x);
  const absY = Math.abs(y);

  // Remove decimal points
  const xInt = getCoefficient(absX);
  const yInt = getCoefficient(absY);

  // Calculate the result
  const shift = getDecimalScale(absY) - getDecimalScale(absX);
  const numerator = xInt * 10 ** Math.max(shift, 0);
  const denominator = yInt * 10 ** Math.max(-shift, 0);
  // Exact integers are divided with a single rounding
  const divisionResult =
    // Stryker disable next-line ConditionalExpression: only skips the slower exact path
    Number.isSafeInteger(numerator) && Number.isSafeInteger(denominator)
      ? numerator / denominator
      : divideInexact(absX, absY);

  if (isFloor) {
    // Apply sign to result
    // biome-ignore lint/suspicious/noExplicitAny: ignore
    return (sign * divisionResult) as any;
  }
  // When isFloor is false, calculate quotient and remainder
  const intQuotient = Math.floor(divisionResult);
  const remainder = xInt % yInt;
  // biome-ignore lint/suspicious/noExplicitAny: ignore
  return [sign * intQuotient, remainder] as any;
};
