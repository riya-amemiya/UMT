import { setOwnProperty } from "./propertyHelpers/setOwnProperty";

import type { PickDeep } from "$/object/pickDeep";
import type { PickDeepKey } from "$/object/pickDeepKey";

/**
Creates a new object by deeply selecting properties from the source object based on specified keys.

@template T - Type of the source object.
@template K - Type of property keys to select. Must be a subset of PickDeepKey<T>.
@param {T} object - The source object to extract properties from.
@param {...K[]} keys - Property keys to extract. Can use dot notation for nested properties.
@returns {PickDeep<T, K>} A new object containing only the specified properties.

@remarks
Only own properties are read and written. A key stops at the first segment
that is not an own property of the source.

**Prototype pollution warning:** This function does not filter out
prototype-polluting keys (`__proto__`, `constructor`, `prototype`). They never
change a prototype here, but the result has them as own properties when the
source does.
If processing user-controlled input, sanitize with the appropriate
`removePrototype*` helper before calling this function:
- `removePrototype` — shallow sanitization of a single object
- `removePrototypeDeep` — recursive sanitization of a single object (for deeply nested data)
- `removePrototypeMap` — shallow sanitization of an array of objects
- `removePrototypeMapDeep` — recursive sanitization of an array of objects (for deeply nested data)

@example
```typescript
const obj = { a: { b: { c: 1, d: 2 }, e: 3 }, f: 4 };
const picked = pickDeep(obj, 'a.b.c', 'f');
// picked will be { a: { b: { c: 1 } }, f: 4 }
```
*/
export const pickDeep = <
  T extends object,
  const K extends readonly PickDeepKey<T>[],
>(
  object: T,
  ...keys: K
): PickDeep<T, K> => {
  const result: Record<string, unknown> = {};

  for (const key of keys) {
    const parts = (key as string).split(".");
    let current: unknown = object;
    let target = result;

    for (const [index, part] of parts.entries()) {
      if (
        current === null ||
        typeof current !== "object" ||
        !Object.hasOwn(current, part)
      ) {
        break;
      }
      const value = (current as Record<string, unknown>)[part];
      if (index === parts.length - 1) {
        setOwnProperty(target, part, value);
        break;
      }
      if (Object.hasOwn(target, part)) {
        // An earlier key picked the whole value, which belongs to the source.
        if (target[part] === value) {
          break;
        }
      } else {
        setOwnProperty(target, part, {});
      }
      current = value;
      target = target[part] as Record<string, unknown>;
    }
  }

  return result as PickDeep<T, K>;
};
