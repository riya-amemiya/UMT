import {
  anything,
  assert,
  constantFrom,
  date as dateArbitrary,
  nat,
  object as objectArbitrary,
  property,
  string,
  subarray,
} from "fast-check";

import { deepClone } from "@/Object/deepClone";
import { removePrototypeDeep } from "@/Object/removePrototypeDeep";

const cloneable = anything({
  // An own __proto__ key replaces the prototype of the clone, as the JSDoc warns.
  key: string().filter((key) => key !== "__proto__"),
  withBigInt: true,
  withMap: true,
  withNullPrototype: true,
  withSet: true,
});

// toEqual matches Map and Set members in any order, so members are compared as lists.
const listed = (value: unknown): unknown => {
  if (value === null || typeof value !== "object") {
    return value;
  }
  const entries =
    value instanceof Map || value instanceof Set
      ? [...value]
      : Object.entries(value);
  return [
    Object.prototype.toString.call(value),
    ...entries.map((entry) =>
      Array.isArray(entry) ? entry.map((part) => listed(part)) : listed(entry),
    ),
  ];
};

const references = (value: unknown): unknown[] => {
  if (value === null || typeof value !== "object") {
    return [];
  }
  const children =
    value instanceof Map || value instanceof Set || Array.isArray(value)
      ? [...value]
      : Object.values(value);
  return [value, ...children.flatMap((child) => references(child))];
};

describe("deepClone properties", () => {
  it("returns the same structure in the same order", async () => {
    await assert(
      property(cloneable, (value) => {
        expect(listed(deepClone(value))).toEqual(listed(value));
      }),
    );
  });

  it("shares no reference with the input at any depth", async () => {
    await assert(
      property(cloneable, (value) => {
        const originals = new Set(references(value));
        expect(
          references(deepClone(value)).filter((reference) =>
            originals.has(reference),
          ),
        ).toEqual([]);
      }),
    );
  });

  it("clones dates, including invalid ones", async () => {
    await assert(
      property(dateArbitrary(), (date) => {
        const [cloned] = deepClone([date]);
        expect(cloned).not.toBe(date);
        expect(cloned).toBeInstanceOf(Date);
        expect(cloned.getTime()).toBe(date.getTime());
      }),
    );
  });

  it("clones regular expressions with their source and flags", async () => {
    await assert(
      property(
        constantFrom("a", "[b-c]+", String.raw`\d/`, "(?<name>x)|y", ""),
        subarray(["d", "g", "i", "m", "s", "u", "y"]),
        nat(),
        (source, flags, lastIndex) => {
          const pattern = new RegExp(source, flags.join(""));
          pattern.lastIndex = lastIndex;
          const cloned = deepClone(pattern);
          expect(cloned).not.toBe(pattern);
          expect(String(cloned)).toBe(String(pattern));
          expect(cloned.lastIndex).toBe(0);
        },
      ),
    );
  });

  it("never changes Object.prototype and keeps a sanitized payload clean", async () => {
    await assert(
      property(
        objectArbitrary({
          key: constantFrom("__proto__", "constructor", "prototype", "a"),
        }),
        (payload) => {
          const before = Reflect.ownKeys(Object.prototype);
          deepClone(payload);
          expect(Reflect.ownKeys(Object.prototype)).toEqual(before);

          const cloned = deepClone(removePrototypeDeep(payload));
          expect(Object.getPrototypeOf(cloned)).toBe(Object.prototype);
          expect(Object.keys(cloned)).toEqual(
            Object.keys(payload).filter((key) => key === "a"),
          );
        },
      ),
    );
  });
});
