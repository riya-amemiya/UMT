import { isDouble } from "@/Validate/isDouble";

/**
Greatest Common Divisor (GCD)
@param  {number} x First number
@param  {number} y Second number
@param  {number[]} z Additional numbers (optional)
@returns number The GCD of all input numbers
@example gcd(12, 18); // 6
*/
export const gcd = (x: number, y: number, ...z: number[]) => {
  if (Number.isInteger(x) && Number.isInteger(y)) {
    const xi = Math.abs(x);
    const yi = Math.abs(y);
    if (xi === 0) {
      return yi;
    }
    if (yi === 0) {
      return xi;
    }
    if (z.length === 0) {
      return gcdPair(xi, yi);
    }
    if (z.every((n) => Number.isInteger(n))) {
      let result = gcdPair(xi, yi);
      for (const n of z) {
        result = gcdPair(result, Math.abs(n));
      }
      return result;
    }
  }

  const allNumbers = [x, y, ...z];

  const hasDecimals = allNumbers.some((number_) => isDouble(number_, false));

  if (hasDecimals) {
    const getDecimalPlaces = (number_: number) => {
      const string_ = number_.toString();
      return string_.includes(".") ? string_.split(".", 2)[1].length : 0;
    };

    const maxDecimalPlaces = Math.max(
      ...allNumbers.map((number_) => getDecimalPlaces(number_)),
    );
    const multiplier = 10 ** maxDecimalPlaces;

    const scaledNumbers = allNumbers.map((number_) =>
      Math.round(number_ * multiplier),
    );
    const result = gcdInteger(
      scaledNumbers[0],
      scaledNumbers[1],
      ...scaledNumbers.slice(2),
    );

    return result / multiplier;
  }

  return gcdInteger(x, y, ...z);
};

const gcdPair = (a: number, b: number): number => {
  let x = a;
  let y = b;
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
};

const gcdInteger = (x: number, y: number, ...z: number[]) => {
  let copyX = Math.abs(Math.round(x));
  const copyY = Math.abs(Math.round(y));

  if (copyX === 0) {
    return copyY;
  }
  if (copyY === 0) {
    return copyX;
  }

  copyX = gcdPair(copyX, copyY);
  for (const element of z) {
    copyX = gcdPair(copyX, Math.abs(Math.round(element)));
  }

  return copyX;
};
