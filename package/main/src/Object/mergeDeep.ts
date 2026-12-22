import type { UnionToIntersection } from "$/logic/unionToIntersection";
import { isPlainObject } from "@/Object/isPlainObject";

/**
Merges source into a copy of target. A source that cannot be merged replaces
the target.
*/
const mergePair = (target: unknown, source: unknown): unknown => {
  if (!(isPlainObject(target) && isPlainObject(source))) {
    return source;
  }

  const result = { ...target };
  for (const key in source) {
    if (Object.hasOwn(source, key)) {
      result[key] = mergePair(result[key], source[key]);
    }
  }
  return result;
};

/**
Deeply merges multiple objects into a single object
@param target - The target object to merge into
@param sources - The source objects to merge from. A source that is null or
undefined is skipped.
@returns The deeply merged object

@remarks
**Prototype pollution warning:** This function does not filter out
prototype-polluting keys (`__proto__`, `constructor`, `prototype`).
If processing user-controlled input, sanitize with the appropriate
`removePrototype*` helper before calling this function:
- `removePrototype` — shallow sanitization of a single object
- `removePrototypeDeep` — recursive sanitization of a single object (for deeply nested data)
- `removePrototypeMap` — shallow sanitization of an array of objects
- `removePrototypeMapDeep` — recursive sanitization of an array of objects (for deeply nested data)
*/
export const mergeDeep = <
  T extends Record<string, unknown>,
  U extends Record<string, unknown>[],
>(
  target: T,
  ...sources: U
): T & UnionToIntersection<U[number]> => {
  let result: unknown = target;
  for (const source of sources) {
    if (source != null) {
      result = mergePair(result, source);
    }
  }
  return result as T & UnionToIntersection<U[number]>;
};
