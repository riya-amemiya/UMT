import { setOwnProperty } from "./propertyHelpers/setOwnProperty";

const copyContainer = (value: unknown): Record<string, unknown> => {
  if (Array.isArray(value)) {
    return value.slice() as unknown as Record<string, unknown>;
  }
  return typeof value === "object" ? { ...value } : {};
};

/**
Reconstructs a nested object from a flat path-keyed object.

The input is not changed: an array or object value that another path extends
is shallow-copied first.

@param {Record<string, unknown>} flat - Flat input keyed by joined paths
@param {string} [separator="."] - Separator used in path keys
@returns {Record<string, unknown>} A nested object

@remarks
**Prototype pollution warning:** This function does not filter out
prototype-polluting keys (`__proto__`, `constructor`, `prototype`). They become
own properties of the result. Sanitize user-controlled keys.

@example
unflattenObject({ "a.b.c": 1, d: 2 }); // { a: { b: { c: 1 } }, d: 2 }
*/
export const unflattenObject = (
  flat: Record<string, unknown>,
  separator = ".",
): Record<string, unknown> => {
  const result: Record<string, unknown> = {};
  const createdContainers = new Set<unknown>();

  for (const key of Object.keys(flat)) {
    const segments = key.split(separator);
    const lastIndex = segments.length - 1;
    let current = result;
    for (let index = 0; index < lastIndex; index++) {
      const segment = segments[index];
      const existing = Object.hasOwn(current, segment)
        ? current[segment]
        : undefined;
      if (createdContainers.has(existing)) {
        current = existing as Record<string, unknown>;
        continue;
      }
      const container = copyContainer(existing);
      createdContainers.add(container);
      setOwnProperty(current, segment, container);
      current = container;
    }
    setOwnProperty(current, segments[lastIndex], flat[key]);
  }
  return result;
};
