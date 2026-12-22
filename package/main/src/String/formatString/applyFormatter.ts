import type { Formatter } from "$/string/formatString/formatter";

/**
Applies a formatter function to a value with optional arguments.

Parses formatter syntax like "upper", "currency(ja-JP,JPY)", "pad(4,0)" and applies
the corresponding formatter function with parsed arguments.

@param value - The value to format
@param formatterString - Formatter name with optional arguments (e.g., "upper", "currency(ja-JP,JPY)")
@param formatters - Available formatter functions
@returns Formatted string, or original string value if formatter not found/invalid

@example
// Simple formatter
applyFormatter("hello", "upper", { upper: (v) => String(v).toUpperCase() }) // → "HELLO"

@example
// Formatter with arguments
applyFormatter(42, "pad(4,0)", { pad: (v, len, char) => String(v).padStart(+len, char) }) // → "0042"

@example
// Invalid formatter returns original value
applyFormatter("test", "invalid!@#", {}) // → "test"
*/
export function applyFormatter(
  value: unknown,
  formatterString: string,
  formatters: Record<string, Formatter>,
): string {
  const match = /^(\w+)(?:\(([^)]*)\))?$/.exec(formatterString);
  if (!match) {
    return String(value);
  }

  const [, formatterName, argumentsString] = match;
  const formatter = Object.hasOwn(formatters, formatterName)
    ? formatters[formatterName]
    : undefined;

  if (!formatter) {
    return String(value);
  }

  const arguments_ = argumentsString ? parseArguments(argumentsString) : [];

  return formatter(value, ...arguments_);
}

/**
Parses comma-separated arguments. Quoted text is taken as it is, while spaces
around the rest are trimmed and an argument that is left empty becomes a space.
@param argumentsString - String containing comma-separated arguments
@returns Array of parsed arguments
*/
function parseArguments(argumentsString: string): string[] {
  const arguments_: string[] = [];
  let argument = "";
  // The quote that opened the current quoted part, undefined outside of one
  let quoteChar: string | undefined;
  // Where the last quoted part of the argument ends, undefined without one
  let quotedEnd: number | undefined;

  const finishArgument = () => {
    arguments_.push(
      quotedEnd === undefined
        ? argument.trim() || " "
        : argument.slice(0, quotedEnd) + argument.slice(quotedEnd).trimEnd(),
    );
    argument = "";
    quotedEnd = undefined;
  };

  for (const char of argumentsString) {
    if (char === quoteChar) {
      quoteChar = undefined;
      quotedEnd = argument.length;
    } else if (quoteChar !== undefined) {
      argument += char;
    } else if (char === '"' || char === "'") {
      quoteChar = char;
      if (quotedEnd === undefined) {
        argument = argument.trimStart();
      }
    } else if (char === ",") {
      finishArgument();
    } else {
      argument += char;
    }
  }
  finishArgument();

  return arguments_;
}
