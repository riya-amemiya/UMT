/**
Removes specified characters from the end of a string

@param {string} string_ - The input string to trim
@param {string} chars - Characters to remove from the end
@returns {string} A new string with specified characters removed from the end
@example
```typescript
trimEndCharacters("hello!!!", "!"); // Returns: "hello"
trimEndCharacters("123---", "-");   // Returns: "123"
trimEndCharacters("abc123", "xyz"); // Returns: "abc123"
```
*/
export const trimEndCharacters = (string_: string, chars: string): string => {
  // Use Set for O(1) character lookups instead of O(m) string.includes()
  const charSet = new Set(chars);
  let endIndex = string_.length;
  // Stryker disable next-line EqualityOperator: at 0 there is no last unit, so the loop ends anyway
  while (endIndex > 0) {
    const lastUnit = string_[endIndex - 1];
    const isSurrogatePair = (string_.codePointAt(endIndex - 2) ?? 0) > 0xff_ff;
    const character = isSurrogatePair
      ? string_.slice(endIndex - 2, endIndex)
      : lastUnit;
    if (!charSet.has(character)) {
      break;
    }
    endIndex -= character.length;
  }
  return string_.slice(0, endIndex);
};
