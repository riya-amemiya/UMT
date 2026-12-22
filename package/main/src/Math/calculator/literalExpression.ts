import { calculatorCore } from "./core";
import { evaluateExpression } from "./evaluateExpression";
import { roundToTenDecimals } from "./roundToTenDecimals";

import { addition } from "@/Math/addition";
import { gcd } from "@/Math/gcd";
import { subtract } from "@/Math/subtract";

const variableName = /^[A-Za-z]+$/;

const isSolvedFor = (variable: string, value: string): boolean => {
  return variableName.test(variable) && !/[A-Za-z]/.test(value);
};

const findCoefficientStart = (side: string, nameStart: number): number => {
  let start = nameStart;
  while (/[\d.]/.test(side.charAt(start - 1))) {
    start--;
  }
  while (/[+-]/.test(side.charAt(start - 1))) {
    start--;
  }
  return start;
};

// Only a sum can be split into terms, so every part but the first one has to
// start with a sign.
const evaluateTerms = (terms: string, start: number): number => {
  if (terms === "") {
    return 0;
  }
  if (start === 0) {
    return evaluateExpression(terms);
  }
  return /^[+-]/.test(terms) ? evaluateExpression(`0${terms}`) : Number.NaN;
};

// Splits "1+2x-3" into the coefficient 2 and the constant -2. Either is NaN if
// the side is not a sum of constants and multiples of the variable.
const parseSide = (side: string) => {
  let coefficient = 0;
  let constant = 0;
  let position = 0;

  for (const match of side.matchAll(/[A-Za-z]+/g)) {
    const start = findCoefficientStart(side, match.index);
    const factor = side.slice(start, match.index);
    constant = addition(
      constant,
      evaluateTerms(side.slice(position, start), position),
    );
    coefficient = addition(
      coefficient,
      evaluateTerms(/[\d.]/.test(factor) ? factor : `${factor}1`, start),
    );
    position = match.index + match[0].length;
  }

  constant = addition(constant, evaluateTerms(side.slice(position), position));
  return { coefficient, constant };
};

// Looks for the smallest power of ten that turns both numbers into integers.
const formatFraction = (numerator: number, denominator: number): string => {
  for (let scale = 1; scale <= 1e10; scale *= 10) {
    const x = Math.round(numerator * scale);
    const y = Math.round(denominator * scale);
    if (x / scale === numerator && y / scale === denominator) {
      // Simplify using greatest common divisor
      const divisor = gcd(x, y);
      return y === divisor
        ? String(x / divisor)
        : `${x / divisor}/${y / divisor}`;
    }
  }
  return String(roundToTenDecimals(numerator / denominator));
};

/**
Solves literal equations with variables
@param {string} x - Equation string
@returns {string} Solution result, an empty string if there is no unique
solution, or the equation unchanged if a side is empty or if it is not linear
in one variable
@example literalExpression("x+1=2"); // "1"
@example literalExpression("2x=6"); // "3"
@example literalExpression("3x+2=8"); // "2"
@example literalExpression("x="); // "x="
*/
export const literalExpression = (x: string): string => {
  const sides = x.split("=").map((side) => side.trim());
  if (sides.length !== 2) {
    return x;
  }

  const [left, right] = sides;
  if (left === "" || right === "") {
    return x;
  }

  // Handle invalid equations like x=x
  if (left === right) {
    return "";
  }

  if (isSolvedFor(left, right)) {
    return calculatorCore(right);
  }
  if (isSolvedFor(right, left)) {
    return calculatorCore(left);
  }

  // Collect the variable on the left side and the constants on the right side
  const leftTerms = parseSide(left);
  const rightTerms = parseSide(right);
  const coefficient = subtract(leftTerms.coefficient, rightTerms.coefficient);
  const constant = roundToTenDecimals(
    subtract(rightTerms.constant, leftTerms.constant),
  );
  if (
    new Set(x.match(/[A-Za-z]+/g)).size > 1 ||
    !Number.isFinite(coefficient) ||
    !Number.isFinite(constant)
  ) {
    return x;
  }
  if (coefficient === 0) {
    return "";
  }

  // Stryker disable next-line EqualityOperator: the coefficient is not zero here
  const numerator = coefficient < 0 ? -constant : constant;
  const denominator = Math.abs(coefficient);

  // If there's no coefficient, return the numerical result
  return denominator === 1 && !/\d[A-Za-z]/.test(x)
    ? String(numerator)
    : formatFraction(numerator, denominator);
};
