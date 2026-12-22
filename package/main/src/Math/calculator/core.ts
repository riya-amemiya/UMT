import { evaluateExpression } from "./evaluateExpression";
import { roundToTenDecimals } from "./roundToTenDecimals";

export const calculatorCore = <T extends Record<string, string | number>>(
  expression: string,
  currencyExchange?: T,
): string => {
  // Handle empty string
  if (expression === "") {
    return "";
  }

  const number_ = Number(expression);
  if (!Number.isNaN(number_)) {
    return String(roundToTenDecimals(number_));
  }

  // A number in parentheses contains no operation and is returned unchanged
  if (
    // Stryker disable next-line StringLiteral: only avoids the slower check below
    expression.includes("(") &&
    !Number.isNaN(Number(expression.replaceAll(/[()]/g, "")))
  ) {
    return expression;
  }

  const result = evaluateExpression(expression, currencyExchange);
  return Number.isNaN(result) ? expression : String(roundToTenDecimals(result));
};
