import { addFieldRule } from "@/Decorator/addFieldRule";
import { collectRules } from "@/Decorator/collectRules";
import { storage } from "@/Decorator/storage";

describe("collectRules", () => {
  it("lists base class fields first and lets a subclass override them", () => {
    const base = {};
    const between = Object.create(base) as object;
    const derived = Object.create(between) as object;
    const validate = () => true;
    addFieldRule(base, "a", { validate, message: "base a" });
    addFieldRule(base, "b", { validate, message: "base b" });
    addFieldRule(derived, "c", { validate, message: "derived c" });
    addFieldRule(derived, "a", { validate, message: "derived a" });

    const collected = collectRules(Object.create(derived) as object);

    expect(
      [...collected].map(([key, { rules }]) => [key, rules[0].message]),
    ).toEqual([
      ["a", "derived a"],
      ["b", "base b"],
      ["c", "derived c"],
    ]);
  });

  it("accepts an object without a prototype", () => {
    expect(collectRules(Object.create(null) as object).size).toBe(0);
  });

  it("ignores rules declared on Object.prototype", () => {
    try {
      addFieldRule(Object.prototype, "a", {
        validate: () => true,
        message: "a",
      });
      expect(collectRules({}).size).toBe(0);
    } finally {
      storage.delete(Object.prototype);
    }
  });
});
