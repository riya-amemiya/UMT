import { unflattenObject } from "@/Object/unflattenObject";

describe("unflattenObject", () => {
  it("rebuilds a nested object from dotted paths", () => {
    expect(unflattenObject({ "a.b.c": 1 })).toEqual({ a: { b: { c: 1 } } });
  });

  it("merges multiple paths into shared parents", () => {
    expect(unflattenObject({ "a.b": 1, "a.c": 2 })).toEqual({
      a: { b: 1, c: 2 },
    });
  });

  it("supports custom separator", () => {
    expect(unflattenObject({ "a/b": 1 }, "/")).toEqual({ a: { b: 1 } });
  });

  it("preserves top-level scalars", () => {
    expect(unflattenObject({ a: 1, b: 2 })).toEqual({ a: 1, b: 2 });
  });

  it("returns empty for empty input", () => {
    expect(unflattenObject({})).toEqual({});
  });

  it("replaces a string that another path extends", () => {
    expect(unflattenObject({ a: "xy", "a.b": 1 })).toEqual({ a: { b: 1 } });
  });

  it("copies an extended array only once", () => {
    const list = [1];
    const result = unflattenObject({ list, "list.x": 1, "list.y": 2 });
    expect(Object.entries(result["list"] as unknown[])).toEqual([
      ["0", 1],
      ["x", 1],
      ["y", 2],
    ]);
    expect(Object.keys(list)).toEqual(["0"]);
  });
});
