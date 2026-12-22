import { isNumber } from "@/Validate/isNumber";

/**
@internal
Finds the longest currency symbol with a numeric rate at a position of a text.
@param {string} text - Text to search
@param {number} index - Position at which the symbol has to start
@param {object} rates - Object mapping currency symbols to conversion rates
@returns {string} The symbol, or an empty string if there is none
@example findCurrencySymbol("1+R$5", 2, { R: 8, R$: 30 }); // "R$"
*/
export const findCurrencySymbol = <T extends Record<string, string | number>>(
  text: string,
  index: number,
  rates: T,
): string => {
  let longest = "";
  for (const symbol in rates) {
    if (
      // Stryker disable next-line EqualityOperator: two matching symbols of the same length are the same symbol
      symbol.length > longest.length &&
      text.startsWith(symbol, index) &&
      isNumber(rates[symbol])
    ) {
      longest = symbol;
    }
  }
  return longest;
};
