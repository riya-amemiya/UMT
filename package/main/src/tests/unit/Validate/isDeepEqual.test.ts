import { createContext, runInContext } from "node:vm";

import { isDeepEqual } from "@/Validate/isDeepEqual";

describe("isDeepEqual", () => {
  describe("basic type comparison", () => {
    it("should compare primitive values correctly", () => {
      expect(isDeepEqual(1, 1)).toBe(true);
      expect(isDeepEqual("test", "test")).toBe(true);
      expect(isDeepEqual(true, true)).toBe(true);
      expect(isDeepEqual(null, null)).toBe(true);
      expect(isDeepEqual(undefined, undefined)).toBe(true);
    });

    it("should return false for different primitive values", () => {
      expect(isDeepEqual(1, 2)).toBe(false);
      expect(isDeepEqual("test", "other")).toBe(false);
      expect(isDeepEqual(true, false)).toBe(false);
      expect(isDeepEqual(null, undefined)).toBe(false);
    });

    it("should use Object.is semantics", () => {
      expect(isDeepEqual(Number.NaN, Number.NaN)).toBe(true);
      expect(isDeepEqual(-0, +0)).toBe(false);
    });

    it("should return false for different types", () => {
      expect(isDeepEqual(1, "1")).toBe(false);
      expect(isDeepEqual(0, false)).toBe(false);
      expect(isDeepEqual([], {})).toBe(false);
    });
  });

  describe("array comparison", () => {
    it("should compare arrays with same elements", () => {
      expect(isDeepEqual([1, 2, 3], [1, 2, 3])).toBe(true);
      expect(isDeepEqual([], [])).toBe(true);
      expect(isDeepEqual([1, [2, 3]], [1, [2, 3]])).toBe(true);
    });

    it("should return false for different arrays", () => {
      expect(isDeepEqual([1, 2, 3], [1, 2, 4])).toBe(false);
      expect(isDeepEqual([1, 2, 3], [1, 2, 3, 4])).toBe(false);
      expect(isDeepEqual([1, 2, 3], [3, 2, 1])).toBe(false);
    });

    it("should handle strictOrder option", () => {
      expect(isDeepEqual([1, 2, 3], [3, 2, 1], { strictOrder: true })).toBe(
        false,
      );
      expect(isDeepEqual([1, 2, 3], [3, 2, 1], { strictOrder: false })).toBe(
        true,
      );
    });

    it("should handle empty stack condition", () => {
      const result = isDeepEqual([], []);
      expect(result).toBe(true);
    });
  });

  describe("object comparison", () => {
    it("should compare objects with same properties", () => {
      expect(isDeepEqual({ a: 1, b: 2 }, { a: 1, b: 2 })).toBe(true);
      expect(isDeepEqual({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
      expect(isDeepEqual({}, {})).toBe(true);
    });

    it("should return false for different objects", () => {
      expect(isDeepEqual({ a: 1, b: 2 }, { a: 1, b: 3 })).toBe(false);
      expect(isDeepEqual({ a: 1, b: 2 }, { a: 1 })).toBe(false);
      expect(isDeepEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    });

    it("should handle nested objects", () => {
      expect(isDeepEqual({ a: { b: 1 } }, { a: { b: 1 } })).toBe(true);
      expect(isDeepEqual({ a: { b: 1 } }, { a: { b: 2 } })).toBe(false);
    });
  });

  describe("Date object comparison", () => {
    it("should compare dates with same time", () => {
      const date1 = new Date("2023-01-01");
      const date2 = new Date("2023-01-01");
      expect(isDeepEqual(date1, date2)).toBe(true);
    });

    it("should return false for different dates", () => {
      const date1 = new Date("2023-01-01");
      const date2 = new Date("2023-01-02");
      expect(isDeepEqual(date1, date2)).toBe(false);
    });
  });

  describe("RegExp object comparison", () => {
    it("should compare RegExp with same pattern and flags", () => {
      expect(isDeepEqual(/abc/g, /abc/g)).toBe(true);
      expect(isDeepEqual(/abc/i, /abc/i)).toBe(true);
    });

    it("should return false for different RegExp", () => {
      expect(isDeepEqual(/abc/g, /abc/i)).toBe(false);
      expect(isDeepEqual(/abc/, /def/)).toBe(false);
    });
  });

  describe("Set object comparison", () => {
    it("should compare Sets with same elements", () => {
      expect(isDeepEqual(new Set([1, 2, 3]), new Set([1, 2, 3]))).toBe(true);
      expect(isDeepEqual(new Set([1, 2, 3]), new Set([3, 2, 1]))).toBe(true);
      expect(isDeepEqual(new Set(), new Set())).toBe(true);
    });

    it("should return false for different Sets", () => {
      expect(isDeepEqual(new Set([1, 2, 3]), new Set([1, 2, 4]))).toBe(false);
      expect(isDeepEqual(new Set([1, 2, 3]), new Set([1, 2, 3, 4]))).toBe(
        false,
      );
    });
  });

  describe("Map object comparison", () => {
    it("should compare Maps with same key-value pairs", () => {
      const map1 = new Map([
        ["a", 1],
        ["b", 2],
      ]);
      const map2 = new Map([
        ["a", 1],
        ["b", 2],
      ]);
      expect(isDeepEqual(map1, map2)).toBe(true);

      const map3 = new Map([
        ["a", 1],
        ["b", 2],
      ]);
      const map4 = new Map([
        ["b", 2],
        ["a", 1],
      ]);
      expect(isDeepEqual(map3, map4)).toBe(true);
    });

    it("should return false for different Maps", () => {
      const map1 = new Map([
        ["a", 1],
        ["b", 2],
      ]);
      const map2 = new Map([
        ["a", 1],
        ["b", 3],
      ]);
      expect(isDeepEqual(map1, map2)).toBe(false);

      const map3 = new Map([["a", 1]]);
      const map4 = new Map([
        ["a", 1],
        ["b", 2],
      ]);
      expect(isDeepEqual(map3, map4)).toBe(false);
    });
  });

  describe("TypedArray comparison", () => {
    it("should compare TypedArrays with same elements", () => {
      expect(
        isDeepEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3])),
      ).toBe(true);
      expect(
        isDeepEqual(new Int32Array([1, 2, 3]), new Int32Array([1, 2, 3])),
      ).toBe(true);
    });

    it("should return false for different TypedArrays", () => {
      expect(
        isDeepEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 4])),
      ).toBe(false);
      expect(
        isDeepEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3, 4])),
      ).toBe(false);
    });

    it("should return false for different TypedArray classes", () => {
      expect(
        isDeepEqual(new Uint8Array([1, 2, 3]), new Int8Array([1, 2, 3])),
      ).toBe(false);
    });
  });

  describe("complex cases", () => {
    it("should handle deeply nested objects", () => {
      const obj1 = {
        a: {
          b: {
            c: [1, 2, { d: "test" }],
          },
        },
      };
      const obj2 = {
        a: {
          b: {
            c: [1, 2, { d: "test" }],
          },
        },
      };
      expect(isDeepEqual(obj1, obj2)).toBe(true);
    });

    it("should handle mixed object types", () => {
      const obj1 = { a: 1, b: "test" };
      const obj2 = { a: 1, b: "test" };
      expect(isDeepEqual(obj1, obj2)).toBe(true);
    });
  });

  describe("edge cases", () => {
    it("should handle null comparisons", () => {
      expect(isDeepEqual(null, null)).toBe(true);
      expect(isDeepEqual(null, {})).toBe(false);
    });

    it("should handle undefined comparisons", () => {
      expect(isDeepEqual(undefined, undefined)).toBe(true);
      expect(isDeepEqual(undefined, {})).toBe(false);
    });

    it("should handle empty objects", () => {
      expect(isDeepEqual({}, {})).toBe(true);
      expect(isDeepEqual([], [])).toBe(true);
    });

    it("should return false for objects with different constructors", () => {
      class A {
        constructor(public value: number) {}
      }
      class B {
        constructor(public value: number) {}
      }
      expect(isDeepEqual(new A(1), new B(1))).toBe(false);
    });

    it("should tell a missing key from an undefined value", () => {
      expect(isDeepEqual({ a: undefined }, { b: 1 })).toBe(false);
      expect(isDeepEqual({ a: undefined }, { b: undefined })).toBe(false);
    });

    it("should handle object with missing keys", () => {
      const obj1 = { a: 1, b: 2 };
      const obj2 = { a: 1, c: 2 };
      expect(isDeepEqual(obj1, obj2)).toBe(false);
    });

    it("should handle circular references", () => {
      const obj1: { a: number; circular?: unknown } = { a: 1 };
      obj1.circular = obj1;

      const obj2: { a: number; circular?: unknown } = { a: 1 };
      obj2.circular = obj2;

      expect(isDeepEqual(obj1, obj2)).toBe(true);
    });

    it("should handle unordered array comparison with no match", () => {
      expect(isDeepEqual([1, 2, 3], [1, 2, 4], { strictOrder: false })).toBe(
        false,
      );
    });
  });

  describe("same reference", () => {
    it("should not read the properties of a shared object", () => {
      let reads = 0;
      const shared = {
        get value() {
          reads++;
          return reads;
        },
      };
      expect(isDeepEqual(shared, shared)).toBe(true);
      expect(reads).toBe(0);
    });

    it("should compare a repeated pair only once", () => {
      let reads = 0;
      const nest = () => {
        let value: unknown = {
          get leaf() {
            reads++;
            return 1;
          },
        };
        for (let depth = 0; depth < 12; depth++) {
          value = [value, value];
        }
        return value;
      };
      expect(isDeepEqual(nest(), nest(), { strictOrder: false })).toBe(true);
      expect(reads).toBe(2);
    });
  });

  describe("objects that look like a built-in", () => {
    it.each([
      "ArrayBuffer",
      "SharedArrayBuffer",
      "DataView",
      "Uint8Array",
      "Map",
      "Set",
      "Date",
      "RegExp",
      "Array",
    ])("should compare the contents of objects tagged %s", (tag) => {
      const own = (a: number) => ({ a, [Symbol.toStringTag]: tag });
      class Tagged {
        constructor(public a: number) {}

        get [Symbol.toStringTag]() {
          return tag;
        }
      }
      expect(isDeepEqual(own(1), own(1))).toBe(true);
      expect(isDeepEqual(own(1), own(2))).toBe(false);
      expect(isDeepEqual(new Tagged(1), new Tagged(1))).toBe(true);
      expect(isDeepEqual(new Tagged(1), new Tagged(2))).toBe(false);
    });

    it("should compare tagged objects that have a length", () => {
      const tagged = (length: number, value: unknown) => ({
        0: value,
        byteLength: 1,
        length,
        [Symbol.toStringTag]: "ArrayBuffer",
      });
      expect(isDeepEqual(tagged(1, 1), tagged(1, "1"))).toBe(false);
      expect(isDeepEqual(tagged(1, BigInt(1)), tagged(1, BigInt(1)))).toBe(
        true,
      );
      expect(isDeepEqual(tagged(1e12, 1), tagged(1e12, 1))).toBe(true);
    });

    // The same constructor gets a pair past the comparison of prototypes.
    it.each<[string, object, object]>([
      ["Date", new Date(0), { a: 1 }],
      ["RegExp", /a/, { toString: () => "/a/" }],
      ["Array", [1], { 0: 1, length: 1 }],
      ["Set", new Set([1]), { size: 1 }],
      ["Map", new Map([[1, 2]]), { size: 1 }],
      ["Uint8Array", new Uint8Array([5]), { 0: 5, length: 1 }],
      ["ArrayBuffer", new ArrayBuffer(1), { byteLength: 1, length: 1 }],
    ])("should tell a real %s from an imitation", (_name, real, data) => {
      const imitation = Object.assign(
        Object.create({ constructor: real.constructor }),
        data,
      );
      expect(isDeepEqual(real, imitation)).toBe(false);
      expect(isDeepEqual(imitation, real)).toBe(false);
    });
  });

  describe("prototypes", () => {
    it("should compare the constructor inherited from the prototype", () => {
      const prototype = { constructor: Object };
      expect(isDeepEqual(Object.create(prototype), {})).toBe(true);
      expect(isDeepEqual(Object.create(null), {})).toBe(false);
      expect(isDeepEqual({}, Object.create(null))).toBe(false);
      expect(isDeepEqual(Object.create(null), Object.create(null))).toBe(true);
    });
  });

  it("should accept a shared prototype whatever its constructor is", () => {
    const prototype = { constructor: Number.NaN };
    expect(
      isDeepEqual(Object.create(prototype), Object.create(prototype)),
    ).toBe(true);
  });

  describe("buffers", () => {
    it("should compare a detached buffer as empty", () => {
      const detached = new ArrayBuffer(4);
      structuredClone(detached, { transfer: [detached] });
      expect(isDeepEqual(detached, new ArrayBuffer(0))).toBe(true);
      expect(isDeepEqual(detached, new ArrayBuffer(4))).toBe(false);
    });

    it.each([
      ["ArrayBuffer", ArrayBuffer],
      ["SharedArrayBuffer", SharedArrayBuffer],
    ])("should compare the bytes of an %s", (_name, BufferConstructor) => {
      const filled = (...bytes: number[]) => {
        const buffer = new BufferConstructor(bytes.length);
        new Uint8Array(buffer).set(bytes);
        return buffer;
      };
      expect(isDeepEqual(filled(1, 2), filled(1, 2))).toBe(true);
      expect(isDeepEqual(filled(1, 2), filled(1, 3))).toBe(false);
      expect(isDeepEqual(filled(0), filled(0, 0))).toBe(false);
    });

    it.each(["ArrayBuffer", "SharedArrayBuffer"])(
      "should compare the bytes of an %s from another realm",
      (name) => {
        const context = createContext({});
        const filled = (byte: number): unknown =>
          runInContext(
            `{
              const buffer = new ${name}(1);
              new Uint8Array(buffer)[0] = ${byte};
              buffer;
            }`,
            context,
          );
        expect(isDeepEqual(filled(1), filled(1))).toBe(true);
        expect(isDeepEqual(filled(1), filled(2))).toBe(false);
      },
    );

    it("should tell an ArrayBuffer from a SharedArrayBuffer", () => {
      expect(isDeepEqual(new ArrayBuffer(2), new SharedArrayBuffer(2))).toBe(
        false,
      );
    });
  });

  describe("Map and Set matching", () => {
    it("should compare the values of equal primitive keys", () => {
      expect(
        isDeepEqual(new Map([["a", { b: 1 }]]), new Map([["a", { b: 1 }]])),
      ).toBe(true);
      expect(
        isDeepEqual(new Map([["a", { b: 1 }]]), new Map([["a", { b: 2 }]])),
      ).toBe(false);
      expect(isDeepEqual(new Map([["a", 1]]), new Map([["b", 1]]))).toBe(false);
    });

    it("should not match an item that both Sets contain a second time", () => {
      const shared = { a: 1 };
      expect(
        isDeepEqual(new Set([shared, { a: 1 }]), new Set([shared, { a: 2 }])),
      ).toBe(false);
    });

    it("should tell object keys from primitive keys", () => {
      expect(
        isDeepEqual(
          new Map<unknown, number>([[{}, 1]]),
          new Map<unknown, number>([["a", 1]]),
        ),
      ).toBe(false);
    });
  });

  it("should withdraw what a failed candidate assumed to be equal", () => {
    const first = { a: 1 };
    const second = { a: 1 };
    expect(
      isDeepEqual(
        [
          [first, 1],
          [first, 2],
        ],
        [
          [second, 2],
          [second, 1],
        ],
        { strictOrder: false },
      ),
    ).toBe(true);
    expect(
      isDeepEqual(
        new Set([
          [[1], 1],
          [[2], 2],
        ]),
        new Set([
          [[1], 2],
          [[2], 1],
        ]),
      ),
    ).toBe(false);
  });

  it("should withdraw the assumption that two different objects are equal", () => {
    const first = { a: 1 };
    const second = { a: 2 };
    expect(
      isDeepEqual(
        [
          [first, 0],
          [first, 1],
        ],
        [
          [second, 1],
          [second, 0],
        ],
        { strictOrder: false },
      ),
    ).toBe(false);
  });
});
