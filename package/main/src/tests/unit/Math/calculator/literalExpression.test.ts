import { literalExpression } from "@/Math/calculator/literalExpression";

describe("literalExpression function", () => {
  // Basic equations with variable on left side
  test("should handle basic equations", () => {
    expect(literalExpression("x=1")).toBe("1");
    expect(literalExpression("x=0")).toBe("0");
    expect(literalExpression("x=-1")).toBe("-1");
  });

  // Basic equations with variable on right side
  test("should handle basic equations (right side)", () => {
    expect(literalExpression("1=x")).toBe("1");
    expect(literalExpression("0=x")).toBe("0");
    expect(literalExpression("-1=x")).toBe("-1");
  });

  // Equations with coefficients and additional terms (variable on left)
  test("should handle equations with mixed numerical and variable parts", () => {
    expect(literalExpression("2x=4")).toBe("2");
    expect(literalExpression("1x=1")).toBe("1");
    expect(literalExpression("3x=-6")).toBe("-2");
    expect(literalExpression("2x+2=4")).toBe("1");
    expect(literalExpression("3x-2=-6")).toBe("-4/3");
  });

  // Equations with coefficients and additional terms (variable on right)
  test("should handle equations with mixed numerical and variable parts (right side)", () => {
    expect(literalExpression("4=2x")).toBe("2");
    expect(literalExpression("1=1x")).toBe("1");
    expect(literalExpression("-6=3x")).toBe("-2");
    expect(literalExpression("4=2x+2")).toBe("1");
    expect(literalExpression("-6=3x-2")).toBe("-4/3");
  });

  // Simplification using greatest common divisor (variable on left)
  test("should simplify when gcd is greater than 1", () => {
    expect(literalExpression("2x=8")).toBe("4");
  });

  // Simplification using greatest common divisor (variable on right)
  test("should simplify when gcd is greater than 1 (right side)", () => {
    expect(literalExpression("8=2x")).toBe("4");
  });

  test("should handle fractions that cannot be simplified to denominator 1", () => {
    expect(literalExpression("6x=4")).toBe("2/3");
  });

  // Invalid equations
  test("should handle invalid equations", () => {
    expect(literalExpression("x=x")).toBe("");
    expect(literalExpression("2*x=2*x")).toBe("");
  });

  test("should handle a variable after the constant", () => {
    expect(literalExpression("1+2x=5")).toBe("2");
    expect(literalExpression("5-x=3")).toBe("2");
    expect(literalExpression("5=1+2x")).toBe("2");
    expect(literalExpression("1+2x-3=4")).toBe("3");
  });

  test("should handle expressions as constants", () => {
    expect(literalExpression("2x=(1+2+3)")).toBe("3");
    expect(literalExpression("x-2^2=0")).toBe("4");
    expect(literalExpression("x=1/3")).toBe("0.3333333333");
    expect(literalExpression("3x=1/3")).toBe("1111111111/10000000000");
  });

  test("should handle spaces around the equals sign", () => {
    expect(literalExpression("2x = 6")).toBe("3");
  });

  test("should handle the variable on both sides", () => {
    expect(literalExpression("2x=x+4")).toBe("4");
    expect(literalExpression("x+1=x")).toBe("");
    expect(literalExpression("x+x=1")).toBe("1/2");
  });

  test("should handle decimal and negative coefficients", () => {
    expect(literalExpression("0.5x=1")).toBe("2");
    expect(literalExpression("-x=5")).toBe("-5");
    expect(literalExpression("2x=0.5")).toBe("1/4");
  });

  test("should return a fraction only if the variable has a coefficient", () => {
    expect(literalExpression("1+x=1.5")).toBe("0.5");
    expect(literalExpression("3x-2x=0.5")).toBe("1/2");
  });

  test("should return the quotient if it has no exact fraction", () => {
    expect(literalExpression("0.00000000004x=1")).toBe("25000000000");
    expect(literalExpression("0.5x=10^308")).toBe("Infinity");
  });

  test("should return equations that cannot be solved unchanged", () => {
    for (const equation of [
      "2x=3+$1",
      "2x=2^2^2^2^2",
      "",
      "=",
      " = ",
      "x=",
      "x = ",
      "=x",
      "=xx",
      "2x=",
      "=2x",
      "5=",
      "=5",
      "x+y=3",
      "x2=4",
      "x2+3=8",
      "3 2x=4",
      "(1+x+1)*2=4",
      "x=1=2",
      "42",
    ]) {
      expect(literalExpression(equation)).toBe(equation);
    }
  });

  test("should return the constant of a solved equation as written", () => {
    expect(literalExpression("x=5/0")).toBe("5/0");
    expect(literalExpression("5/0=x")).toBe("5/0");
    expect(literalExpression("ab=(5)")).toBe("(5)");
  });
});
