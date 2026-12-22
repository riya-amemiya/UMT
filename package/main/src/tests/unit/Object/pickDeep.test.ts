import { pickDeep } from "@/Object/pickDeep";
import { removePrototype } from "@/Object/removePrototype";

describe("pickDeep function", () => {
  test("should select simple keys", () => {
    const obj = { a: 1, b: 2, c: 3 };
    const result = pickDeep(obj, "a", "c");
    expect(result).toEqual({ a: 1, c: 3 });
  });

  test("should select nested keys", () => {
    const obj = { a: { b: { c: 1, d: 2 }, e: 3 }, f: 4 };
    const result = pickDeep(obj, "a.b.c", "f");
    expect(result).toEqual({ a: { b: { c: 1 } }, f: 4 });
  });

  test("should handle non-existent keys", () => {
    const obj = { a: 1, b: 2 };
    // @ts-expect-error
    const result = pickDeep(obj, "a", "c");
    expect(result).toEqual({ a: 1 });
  });

  test("should handle no keys specified", () => {
    const obj = { a: 1, b: 2 };
    const result = pickDeep(obj);
    expect(result).toEqual({});
  });

  test("should handle objects containing arrays", () => {
    const obj = { a: [{ b: 1 }, { c: 2 }], d: 3 };
    const result = pickDeep(obj, "a", "d");
    expect(result).toEqual(obj);
  });

  test("should handle objects with null or undefined properties", () => {
    const obj = { a: null, b: undefined, c: 3 };
    const result = pickDeep(obj, "a", "b", "c");
    expect(result).toEqual({ a: null, b: undefined, c: 3 });
  });

  test("should handle deeply nested keys", () => {
    const obj = {
      a: {
        b: {
          c: {
            d: {
              e: 5,
            },
          },
        },
      },
    };
    const result = pickDeep(obj, "a.b.c.d.e");
    expect(result).toEqual({
      a: {
        b: {
          c: {
            d: {
              e: 5,
            },
          },
        },
      },
    });
  });

  test("should handle keys that reference entire objects", () => {
    const obj = { a: { b: 1, c: 2 }, d: 3 };
    const result = pickDeep(obj, "a");
    expect(result).toEqual({ a: { b: 1, c: 2 } });
  });

  test("should handle keys without dots", () => {
    const obj = { a: { b: 1 }, c: 2 };
    const result = pickDeep(obj, "a", "c");
    expect(result).toEqual({ a: { b: 1 }, c: 2 });
  });

  test("should handle empty string keys", () => {
    const obj = { a: 1, b: 2 };
    // @ts-expect-error
    const result = pickDeep(obj, "");
    expect(result).toEqual({});
  });

  test("should handle keys containing numbers", () => {
    const obj = { a: { "1": 1, "2": 2 }, b: 3 };
    const result = pickDeep(obj, "a.1");
    expect(result).toEqual({ a: { "1": 1 } });
  });

  test("should handle non-existent nested paths", () => {
    const obj = { a: { b: 1 } };
    // @ts-expect-error
    const result = pickDeep(obj, "a.b.c");
    expect(result).toEqual({ a: { b: {} } });
  });

  test("should handle multiple nested keys simultaneously", () => {
    const obj = {
      user: { name: "Alice", address: { city: "Tokyo", zip: "12345" } },
      posts: [
        { id: 1, title: "Post 1" },
        { id: 2, title: "Post 2" },
      ],
    };
    const result = pickDeep(obj, "user.name", "user.address.city", "posts");
    expect(result).toEqual({
      user: { name: "Alice", address: { city: "Tokyo" } },
      posts: [
        { id: 1, title: "Post 1" },
        { id: 2, title: "Post 2" },
      ],
    });
  });

  test("should handle duplicate keys", () => {
    const obj = { a: 1, b: 2, c: 3 };
    const result = pickDeep(obj, "a", "a", "c");
    expect(result).toEqual({ a: 1, c: 3 });
  });

  test("should prevent prototype pollution via __proto__", () => {
    const payload = JSON.parse('{"__proto__": {"polluted": true}}') as Record<
      string,
      unknown
    >;
    const sanitized = removePrototype(payload) as Record<string, unknown>;
    const result = pickDeep(
      sanitized,
      // biome-ignore lint/suspicious/noExplicitAny: testing invalid keys
      "__proto__.polluted" as any,
    );
    expect(
      // biome-ignore lint/suspicious/noExplicitAny: ignore
      (result as any).polluted,
    ).toBeUndefined();
    expect(
      // biome-ignore lint/suspicious/noExplicitAny: ignore
      ({} as any).polluted,
    ).toBeUndefined();
  });

  test("should prevent prototype pollution via constructor", () => {
    const payload = JSON.parse(
      '{"constructor": {"prototype": {"polluted": true}}}',
    ) as Record<string, unknown>;
    const sanitized = removePrototype(payload) as Record<string, unknown>;

    const result = pickDeep(
      sanitized,
      // biome-ignore lint/suspicious/noExplicitAny: ignore
      "constructor.prototype.polluted" as any,
    );
    expect(result.constructor).toBe(Object);
    expect(
      // biome-ignore lint/suspicious/noExplicitAny: ignore
      (Object.prototype as any).polluted,
    ).toBeUndefined();
  });

  test("should prevent prototype pollution via prototype", () => {
    const payload = JSON.parse('{"prototype": {"polluted": true}}') as Record<
      string,
      unknown
    >;
    const sanitized = removePrototype(payload) as Record<string, unknown>;

    const result = pickDeep(
      sanitized,
      // biome-ignore lint/suspicious/noExplicitAny: ignore
      "prototype.polluted" as any,
    );
    expect(
      // biome-ignore lint/suspicious/noExplicitAny: ignore
      (result as any).prototype,
    ).toBeUndefined();
  });

  test("should preserve reference equality for fully-picked nested objects", () => {
    const nested = { b: 1 };
    const object = { a: nested };

    const result = pickDeep(object, "a");

    expect(result.a).toBe(nested);
  });

  test("should allocate a new intermediate object when only a sub-path is picked", () => {
    const object = { a: { b: { c: 1, d: 2 } } };

    const result = pickDeep(object, "a.b.c");

    expect(result.a.b).not.toBe(object.a.b);
    expect(result.a).not.toBe(object.a);
  });

  test("should pick all requested paths independently", () => {
    const object = {
      a: { b: { c: 1, d: 2 }, e: 3 },
      f: { g: 4, h: 5 },
    };

    const result = pickDeep(object, "a.b.c", "a.e", "f.g");

    expect(result).toEqual({ a: { b: { c: 1 }, e: 3 }, f: { g: 4 } });
  });

  test("should create an empty placeholder when a path steps into a primitive mid-way", () => {
    const object = { a: 1 } as Record<string, unknown>;

    const result = pickDeep(
      object,
      // biome-ignore lint/suspicious/noExplicitAny: ignore
      "a.b" as any,
    );

    // `a` exists but is a primitive, so pickDeep creates an empty intermediate
    // object at `a` and stops. This documents the library's actual behavior.
    expect(result).toEqual({ a: {} });
  });

  test("should merge sibling paths into the same intermediate object", () => {
    const object = { a: { b: 1, c: 2, d: 3 } };

    const result = pickDeep(object, "a.b", "a.c");

    expect(result).toEqual({ a: { b: 1, c: 2 } });
    // Both picks shared the same `a` intermediate — verify reference equality
    // of the intermediate (not the original).
    expect(result.a).not.toBe(object.a);
  });

  test("should pick array elements into an object", () => {
    const object: Record<string, unknown> = { a: ["x", "y"] };

    const result = pickDeep(object, "a.1");

    expect(result).toEqual({ a: { "1": "y" } });
  });

  test("should ignore inherited properties", () => {
    const object = Object.create({ a: { b: 1 } }) as { a: { b: number } };

    expect(pickDeep(object, "a")).toEqual({});
    expect(pickDeep(object, "a.b")).toEqual({});
  });

  test("should copy an own __proto__ property as an own property", () => {
    const object = JSON.parse('{"__proto__": {"a": 1, "b": 2}}') as Record<
      string,
      unknown
    >;

    const result = pickDeep(object, "__proto__.a");

    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    expect(Object.entries(result)).toEqual([["__proto__", { a: 1 }]]);
  });

  test("should handle undefined values as valid leaves", () => {
    const object = { a: { b: undefined, c: 1 } };

    const result = pickDeep(object, "a.b");

    expect(result).toEqual({ a: { b: undefined } });
    expect(Object.hasOwn(result.a, "b")).toBe(true);
  });

  test("should not read properties of a string", () => {
    const source = { a: "text" };
    expect(pickDeep(source, "a.length" as "a")).toEqual({ a: {} });
  });
});
