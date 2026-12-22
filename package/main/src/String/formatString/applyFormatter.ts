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
Parses comma-separated arguments while preserving quoted strings
@param argumentsString - String containing comma-separated arguments
@returns Array of parsed arguments
*/
function parseArguments(argumentsString: string): string[] {
  const arguments_: string[] = [];
  const chars: string[] = [];
  // The quote that opened the current quoted part, undefined outside of one
  let quoteChar: string | undefined;

  for (const char of argumentsString) {
    if (quoteChar === undefined && (char === '"' || char === "'")) {
      quoteChar = char;
      continue;
    }

    if (char === quoteChar) {
      quoteChar = undefined;
      continue;
    }

    if (quoteChar === undefined && char === ",") {
      const trimmed = chars.join("").trim();
      arguments_.push(trimmed === "" ? " " : trimmed);
      chars.length = 0;
      continue;
    }

    chars.push(char);
  }

  // Handle last argument
  const trimmed = chars.join("").trim();
  arguments_.push(trimmed === "" ? " " : trimmed);

  return arguments_;
}
