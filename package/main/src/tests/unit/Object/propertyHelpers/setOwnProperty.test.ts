import { setOwnProperty } from "@/Object/propertyHelpers/setOwnProperty";

describe("setOwnProperty", () => {
  it("assigns an ordinary key", () => {
    const object: Record<string, unknown> = { a: 1 };
    setOwnProperty(object, "a", 2);
    setOwnProperty(object, "toString", 3);
    expect(Object.entries(object)).toEqual([
      ["a", 2],
      ["toString", 3],
    ]);
  });

  it("stores __proto__ as an own property like any other", () => {
    const object: Record<string, unknown> = {};
    const value = { a: 1 };
    setOwnProperty(object, "__proto__", value);
    expect(Object.getPrototypeOf(object)).toBe(Object.prototype);
    expect(Object.getOwnPropertyDescriptor(object, "__proto__")).toEqual({
      configurable: true,
      enumerable: true,
      value,
      writable: true,
    });
  });

  it("overwrites an own __proto__ property", () => {
    const object: Record<string, unknown> = {};
    setOwnProperty(object, "__proto__", 1);
    setOwnProperty(object, "__proto__", 2);
    expect(Object.entries(object)).toEqual([["__proto__", 2]]);
  });

  it("shortens an array through its length", () => {
    const array = [1, 2, 3];
    setOwnProperty(array as unknown as Record<string, unknown>, "length", 1);
    expect(array).toEqual([1]);
  });
});
