/**
@internal
Assigns a value to an own property of a plain object. A normal assignment to
`__proto__` calls the inherited setter, so that key is defined instead.
@param object - Object to change
@param key - Name of the property
@param value - Value to store
*/
export const setOwnProperty = (
  object: Record<string, unknown>,
  key: string,
  value: unknown,
): void => {
  if (key === "__proto__") {
    Object.defineProperty(object, key, {
      configurable: true,
      enumerable: true,
      value,
      writable: true,
    });
    return;
  }
  object[key] = value;
};
