import { findCurrencySymbol } from "@/Math/calculator/findCurrencySymbol";

describe("findCurrencySymbol function", () => {
  test("should return the longest symbol at the position", () => {
    expect(findCurrencySymbol("R$5", 0, { R: 8, R$: 30 })).toBe("R$");
    expect(findCurrencySymbol("R$5", 0, { R$: 30, R: 8 })).toBe("R$");
    expect(findCurrencySymbol("1+R$5", 2, { R: 8, R$: 30 })).toBe("R$");
  });

  test("should return an empty string without a match", () => {
    expect(findCurrencySymbol("1+$5", 0, { $: 100 })).toBe("");
    expect(findCurrencySymbol("$5", 0, {})).toBe("");
  });

  test("should ignore symbols without a numeric rate", () => {
    expect(findCurrencySymbol("$5", 0, { $: "invalid" })).toBe("");
    expect(findCurrencySymbol("$5", 0, { $: "1.5" })).toBe("$");
  });
});
