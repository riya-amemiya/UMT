import { evaluateExpression } from "@/Math/calculator/evaluateExpression";

describe("evaluateExpression function", () => {
  test("should resolve operators by precedence and associativity", () => {
    expect(evaluateExpression("1+2*3^2")).toBe(19);
    expect(evaluateExpression("2^3^2")).toBe(512);
    expect(evaluateExpression("8/4/2")).toBe(1);
    expect(evaluateExpression("8-4-2")).toBe(2);
    expect(evaluateExpression("8/2*(2+2)")).toBe(16);
  });

  test("should read signs, decimals and exponents", () => {
    expect(evaluateExpression("-2^2")).toBe(4);
    expect(evaluateExpression("5-+3")).toBe(2);
    expect(evaluateExpression("5--3")).toBe(8);
    expect(evaluateExpression("5---3")).toBe(2);
    expect(evaluateExpression("3*--2")).toBe(6);
    expect(evaluateExpression("-(1+2)*2")).toBe(-6);
    expect(evaluateExpression("-(1+1)^2")).toBe(4);
    expect(evaluateExpression(".5+1.")).toBe(1.5);
    expect(evaluateExpression("1e3+1E-1+2e+1")).toBe(1020.1);
    expect(evaluateExpression("(1e3)*2e10")).toBe(2e13);
  });

  test("should convert the amounts of the longest matching symbol", () => {
    const rates = { R: 8, R$: 30, "A+B": 2 };
    expect(evaluateExpression("R1+R$1.5*2-A+B3", rates)).toBe(92);
    expect(evaluateExpression("(R$1)", rates)).toBe(30);
  });

  test("should tell the symbol e from an exponent", () => {
    expect(evaluateExpression("e5", { e: 2 })).toBe(10);
    expect(evaluateExpression("1e5+e5", { e: 2 })).toBe(100_010);
  });

  test("should not read a number as a symbol", () => {
    expect(evaluateExpression("12+0", { 1: 5 })).toBe(12);
  });

  test("should return NaN for incomplete or unknown input", () => {
    for (const expression of [
      "",
      "1+",
      "*2",
      "(1",
      "1)",
      "5)-3",
      "()",
      "2(3)",
      "(2)3",
      "1.2.3",
      ".",
      "1e",
      "1e+",
      "(1e)",
      "1e)",
      "1e(2)",
      "1e*2",
      "1 + 1",
      "a",
      "5/0",
      "(5/0)^0",
    ]) {
      expect(evaluateExpression(expression)).toBeNaN();
      expect(evaluateExpression(expression, { $: 2 })).toBeNaN();
    }
    expect(evaluateExpression("$+1", { $: 2 })).toBeNaN();
  });

  test("should evaluate deep nesting and long chains", () => {
    const depth = 100_000;
    expect(
      evaluateExpression(`${"(".repeat(depth)}1+1${")".repeat(depth)}`),
    ).toBe(2);
    expect(evaluateExpression(`1${"+1".repeat(depth)}`)).toBe(depth + 1);
    expect(evaluateExpression(`1${"^1".repeat(depth)}`)).toBe(1);
  });
});
