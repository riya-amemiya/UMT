/**
Options for isDeepEqual comparison
*/
export interface IsDeepEqualOptions {
  /**
  Whether to ignore array order when comparing arrays
  @default true
  */
  strictOrder?: boolean;
}

/**
Performs a deep equality comparison between two values

@param a - First value to compare
@param b - Second value to compare
@param options - Comparison options
@returns true if values are deeply equal, false otherwise

@example
```typescript
isDeepEqual({ a: 1, b: [2, 3] }, { b: [2, 3], a: 1 }); // true
isDeepEqual([1, 2, 3], [3, 2, 1]); // false
isDeepEqual([1, 2, 3], [3, 2, 1], { strictOrder: false }); // true
isDeepEqual(new Set([1, 2]), new Set([2, 1])); // true
isDeepEqual(new Map([['a', 1]]), new Map([['a', 1]])); // true
```
*/
export function isDeepEqual(
  a: unknown,
  b: unknown,
  options: IsDeepEqualOptions = {},
): boolean {
  if (!(isObject(a) && isObject(b))) {
    return Object.is(a, b);
  }

  const { strictOrder: isStrictOrder = true } = options;
  // The outermost pair is not recorded. A cycle through it ends one round
  // later, and flat objects need no record at all.
  return (
    a === b ||
    // Stryker disable next-line ArrayDeclaration: only entries added later are read
    compareObjects(a, b, { isStrictOrder, parents: new Map(), assumed: [] })
  );
}

/**
State of one isDeepEqual call. Objects that are assumed equal form a tree: each
one points towards the object that stands for its group. A pair is assumed
equal as soon as its comparison starts, which ends cycles, and stays so unless
it turns out to differ, which keeps shared references from being compared over
and over.
*/
interface ComparisonContext {
  isStrictOrder: boolean;
  parents: Map<object, object>;
  assumed: object[];
}

function isObject(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}

function findRepresentative(
  value: object,
  parents: Map<object, object>,
): object {
  let representative = value;
  let parent = parents.get(value);
  while (parent !== undefined) {
    representative = parent;
    parent = parents.get(parent);
  }
  return representative;
}

function compare(x: unknown, y: unknown, context: ComparisonContext): boolean {
  if (Object.is(x, y)) {
    return true;
  }

  if (!(isObject(x) && isObject(y))) {
    return false;
  }

  const { parents, assumed } = context;
  const representativeX = findRepresentative(x, parents);
  const representativeY = findRepresentative(y, parents);
  if (representativeX === representativeY) {
    return true;
  }
  parents.set(representativeX, representativeY);
  assumed.push(representativeX);

  return compareObjects(x, y, context);
}

function compareObjects(
  x: object,
  y: object,
  context: ComparisonContext,
): boolean {
  // Read from the prototype, because an own "constructor" key is plain data.
  const prototypeX = Object.getPrototypeOf(x) as object | null;
  const prototypeY = Object.getPrototypeOf(y) as object | null;
  if (
    prototypeX !== prototypeY &&
    prototypeX?.constructor !== prototypeY?.constructor
  ) {
    return false;
  }

  if (x instanceof Date && y instanceof Date) {
    return x.getTime() === y.getTime();
  }

  if (x instanceof RegExp && y instanceof RegExp) {
    return x.toString() === y.toString();
  }

  if (Array.isArray(x) && Array.isArray(y)) {
    if (x.length !== y.length) {
      return false;
    }

    if (!context.isStrictOrder) {
      return matchAll(x, y, compare, context);
    }

    for (const [index, element] of x.entries()) {
      if (!compare(element, y[index], context)) {
        return false;
      }
    }
    return true;
  }

  if (x instanceof Set && y instanceof Set) {
    return (
      x.size === y.size &&
      matchAll(
        [...x].filter((item) => !y.has(item)),
        [...y].filter((item) => !x.has(item)),
        compare,
        context,
      )
    );
  }

  if (x instanceof Map && y instanceof Map) {
    return x.size === y.size && compareMaps(x, y, context);
  }

  if (ArrayBuffer.isView(x) && ArrayBuffer.isView(y)) {
    return hasSameElements(toElements(x), toElements(y));
  }

  if (isBuffer(x) && isBuffer(y)) {
    return (
      x.byteLength === y.byteLength &&
      // A detached buffer is empty, and a view on it would throw.
      (x.byteLength === 0 ||
        hasSameElements(new Uint8Array(x), new Uint8Array(y)))
    );
  }

  const keysX = Object.keys(x);
  const keysY = Object.keys(y);

  if (keysX.length !== keysY.length) {
    return false;
  }

  for (const key of keysX) {
    if (!Object.hasOwn(y, key)) {
      return false;
    }
  }

  for (const key of keysX) {
    if (
      !compare(
        (x as Record<string, unknown>)[key],
        (y as Record<string, unknown>)[key],
        context,
      )
    ) {
      return false;
    }
  }

  return true;
}

function compareMaps(
  x: Map<unknown, unknown>,
  y: Map<unknown, unknown>,
  context: ComparisonContext,
): boolean {
  const objectKeyEntries: [unknown, unknown][] = [];
  for (const entry of x) {
    const [key, value] = entry;
    if (isObject(key)) {
      objectKeyEntries.push(entry);
    } else if (!(y.has(key) && compare(value, y.get(key), context))) {
      return false;
    }
  }
  return matchAll(
    objectKeyEntries,
    // Stryker disable next-line MethodExpression: primitive keys match no object
    [...y].filter(([key]) => isObject(key)),
    compareEntries,
    context,
  );
}

function compareEntries(
  entryX: [unknown, unknown],
  entryY: [unknown, unknown],
  context: ComparisonContext,
): boolean {
  return (
    compare(entryX[0], entryY[0], context) &&
    compare(entryX[1], entryY[1], context)
  );
}

/**
Pairs every item of one list with an equal item of the other. Taking the first
free partner is enough because equality is transitive: items that could take
each other's partners are equal and therefore interchangeable.
@param itemsX - Items that each need a partner of their own
@param itemsY - Candidates, at most as many as itemsX
@param compareItems - Comparison of two items
@param context - State of the current isDeepEqual call
@returns true if every item found a partner, false otherwise
*/
function matchAll<T>(
  itemsX: T[],
  itemsY: T[],
  compareItems: (x: T, y: T, context: ComparisonContext) => boolean,
  context: ComparisonContext,
): boolean {
  // Performance: Use Set<number> to track matched indices instead of
  // splice(), avoiding O(n) array shifts per removal (O(n²) → O(n)).
  const usedIndices = new Set<number>();
  for (const itemX of itemsX) {
    let isFound = false;
    for (const [index, itemY] of itemsY.entries()) {
      if (usedIndices.has(index)) {
        continue;
      }

      if (compareCandidates(itemX, itemY, compareItems, context)) {
        usedIndices.add(index);
        isFound = true;
        break;
      }
    }
    if (!isFound) {
      return false;
    }
  }
  return true;
}

/**
Compares two items that may still find other partners. A mismatch rules out
only this pair, so what was assumed on the way is withdrawn. Any other mismatch
ends the whole comparison.
@param x - Item that needs a partner
@param y - Candidate
@param compareItems - Comparison of two items
@param context - State of the current isDeepEqual call
@returns true if the items are equal, false otherwise
*/
function compareCandidates<T>(
  x: T,
  y: T,
  compareItems: (x: T, y: T, context: ComparisonContext) => boolean,
  context: ComparisonContext,
): boolean {
  const { parents, assumed } = context;
  const assumedCount = assumed.length;
  const isEqual = compareItems(x, y, context);
  if (!isEqual) {
    for (const value of assumed.splice(assumedCount)) {
      parents.delete(value);
    }
  }
  return isEqual;
}

/**
Checks for ArrayBuffer and SharedArrayBuffer, also from another realm. The tag
only selects the check, because any object can carry it. The getter and the
DataView throw for everything but a real buffer.
@param value - Object to check
@returns true if the object is a buffer
*/
function isBuffer(value: object): value is ArrayBufferLike {
  const tag = (value as { [Symbol.toStringTag]?: unknown })[Symbol.toStringTag];
  try {
    if (tag === "ArrayBuffer") {
      // A DataView would reject a detached buffer.
      return (
        value instanceof ArrayBuffer ||
        typeof Reflect.get(ArrayBuffer.prototype, "byteLength", value) ===
          "number"
      );
    }
    // Browsers define the constructor SharedArrayBuffer only for cross-origin
    // isolated pages, but a DataView accepts such a buffer everywhere.
    // Stryker disable next-line ConditionalExpression: the tag only saves time
    if (tag === "SharedArrayBuffer") {
      return new DataView(value as SharedArrayBuffer).buffer === value;
    }
  } catch {
    // The tag belongs to an object that is no buffer.
  }
  return false;
}

/**
Gives access to the elements of a typed array or to the bytes of a DataView
@param view - Typed array or DataView
@returns The typed array itself, or the bytes that the DataView covers
*/
function toElements(view: ArrayBufferView): Uint8Array {
  return view instanceof DataView
    ? new Uint8Array(view.buffer, view.byteOffset, view.byteLength)
    : (view as Uint8Array);
}

/**
Compares two typed arrays element by element with Object.is
@param x - First typed array
@param y - Second typed array
@returns true if both have the same length and the same elements
*/
function hasSameElements(x: Uint8Array, y: Uint8Array): boolean {
  return (
    x.length === y.length &&
    x.every((element, index) => Object.is(element, y[index]))
  );
}
