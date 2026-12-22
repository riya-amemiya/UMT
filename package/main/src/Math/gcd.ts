import { getDecimalScale } from "./helpers/getDecimalScale";
import { scaleByPowerOfTen } from "./helpers/scaleByPowerOfTen";

const gcdPair = (a: number, b: number): number => {
  let x = a;
  let y = b;
  while (y > 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  // y is NaN instead of 0 when a value is not finite
  return y === 0 ? x : y;
};

const gcdIntegers = (x: number, y: number, z: number[]): number => {
  let result = gcdPair(Math.abs(x), Math.abs(y));
  for (const n of z) {
    result = gcdPair(result, Math.abs(n));
  }
  return result;
};

/**
Greatest Common Divisor (GCD)
@param  {number} x First number
@param  {number} y Second number
@param  {number[]} z Additional numbers (optional)
@returns number The GCD of all input numbers, or NaN when the GCD of non-zero
numbers involves NaN or Infinity
@example gcd(12, 18); // 6
@example gcd(0, 0.5, 0.75); // 0.25
*/
export const gcd = (x: number, y: number, ...z: number[]): number => {
  // Stryker disable ConditionalExpression,BlockStatement,ArrowFunction: only skips the decimal conversion
  if (
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    z.every((n) => Number.isInteger(n))
  ) {
    return gcdIntegers(x, y, z);
  }
  // Stryker restore ConditionalExpression,BlockStatement,ArrowFunction

  const scale = Math.max(
    getDecimalScale(x),
    getDecimalScale(y),
    ...z.map((n) => getDecimalScale(n)),
  );
  const toInteger = (n: number) => Math.round(scaleByPowerOfTen(n, scale));
  const result = gcdIntegers(
    toInteger(x),
    toInteger(y),
    z.map((n) => toInteger(n)),
  );
  return scaleByPowerOfTen(result, -scale);
};
