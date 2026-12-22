import { calculator } from "@/Math/calculator";

describe("calculator function", () => {
  // Addition
  test("should handle addition", () => {
    expect(calculator("1+")).toBe("1+");
    expect(calculator("1+1")).toBe("2");
    expect(calculator("1+1+1")).toBe("3");
    expect(calculator("1+1+1+1")).toBe("4");
    expect(calculator("1+1+1+1+1")).toBe("5");
  });

  // Subtraction
  test("should handle subtraction", () => {
    expect(calculator("1-")).toBe("1-");
    expect(calculator("1-1")).toBe("0");
    expect(calculator("1-1-1")).toBe("-1");
    expect(calculator("1-1-1-1")).toBe("-2");
    expect(calculator("1-1-1-1-1")).toBe("-3");
  });

  // Multiplication
  test("should handle multiplication", () => {
    expect(calculator("2*")).toBe("2*");
    expect(calculator("2*2")).toBe("4");
    expect(calculator("2*2*2")).toBe("8");
    expect(calculator("2*2*2*2")).toBe("16");
    expect(calculator("2*2*2*2*2")).toBe("32");
  });

  // Division
  test("should handle division", () => {
    expect(calculator("2/")).toBe("2/");
    expect(calculator("2/2")).toBe("1");
    expect(calculator("2/2/2")).toBe("0.5");
    expect(calculator("2/2/2/2")).toBe("0.25");
    expect(calculator("2/2/2/2/2")).toBe("0.125");
  });

  // Exponentiation
  test("should handle exponentiation", () => {
    expect(calculator("2^")).toBe("2^");
    expect(calculator("2^2")).toBe("4");
    expect(calculator("2^2^2")).toBe("16");
    expect(calculator("2^2^2^2")).toBe("65536");
    expect(calculator("2^2^2^2^2")).toBe("Infinity");
    expect(calculator("3^4")).toBe("81");
    expect(calculator("3^4^2")).toBe("43046721");
  });

  // Parentheses
  test("should handle parentheses", () => {
    expect(calculator("(1+1)")).toBe("2");
    expect(calculator("(1")).toBe("(1");
    expect(calculator("(1+")).toBe("(1+");
    expect(calculator("1)")).toBe("1)");
    expect(calculator("(1)")).toBe("(1)");
    expect(calculator("(1+1)+(1+1)")).toBe("4");
  });

  // Equations
  test("should handle equations", () => {
    expect(calculator("2x=(1+1)+(1+1)+(1+1)")).toBe("3");
  });

  // Variables and currency conversion
  test("should handle variables", () => {
    expect(calculator("$10*2", { $: 100 })).toBe("2000");
    expect(calculator("2*$10", { $: 100 })).toBe("2000");
  });

  test("should resolve operators by precedence", () => {
    expect(calculator("2+3*4")).toBe("14");
    expect(calculator("2*3+4")).toBe("10");
    expect(calculator("2^2*3")).toBe("12");
    expect(calculator("8/2*4")).toBe("16");
    expect(calculator("10-4+3")).toBe("9");
  });

  test("should keep the operator in front of a signed or zero result", () => {
    expect(calculator("10-2*0")).toBe("10");
    expect(calculator("10-2^2")).toBe("6");
    expect(calculator("10-2*-3")).toBe("16");
    expect(calculator("10-2*(1-4)")).toBe("16");
    expect(calculator("10-4/-2")).toBe("12");
  });

  test("should treat a sign as part of its operand", () => {
    expect(calculator("-2^2")).toBe("4");
    expect(calculator("10+-2^2")).toBe("14");
    expect(calculator("10--2^2")).toBe("14");
    expect(calculator("2^-1")).toBe("0.5");
    expect(calculator("-(2-5)")).toBe("3");
  });

  test("should handle nested parentheses", () => {
    expect(calculator("(1+2+3)")).toBe("6");
    expect(calculator("((2+3))")).toBe("5");
    expect(calculator("2*((1+2)*3-(4-1))")).toBe("12");
    expect(calculator("(1)+2")).toBe("3");
  });

  test("should continue with very small and very large numbers", () => {
    expect(calculator("1/10000000+1")).toBe("1.0000001");
    expect(calculator("964374239")).toBe("964374239");
    expect(calculator("262839.59")).toBe("262839.59");
  });

  test("should return expressions that cannot be evaluated unchanged", () => {
    for (const expression of [
      "1+5/0",
      "(0/0)^0",
      "1+2+a",
      "2(3+4)",
      "(1+2",
      "1+2)",
      "()",
      "1.2.3+4",
      "$1+2",
    ]) {
      expect(calculator(expression)).toBe(expression);
    }
  });

  test("should keep a sum with an unmatched closing parenthesis unchanged", () => {
    expect(calculator("5)-3")).toBe("5)-3");
  });

  test("should return incomplete equations unchanged", () => {
    for (const equation of ["x=", "=x", "=xx", "2x=", "=5", "="]) {
      expect(calculator(equation)).toBe(equation);
    }
  });

  test("should convert every amount of an expression", () => {
    expect(calculator("$1+$2", { $: 100 })).toBe("300");
    expect(calculator("$4/$2", { $: 100 })).toBe("2");
    expect(calculator("-$1.5*2", { $: 100 })).toBe("-300");
    expect(calculator("($1)", { $: 100 })).toBe("100");
    expect(calculator("R5+R$5", { R: 8, R$: 30 })).toBe("190");
  });

  test("should return for equations with constants in every position", () => {
    expect(calculator("1+2x=5")).toBe("2");
    expect(calculator("5-x=3")).toBe("2");
    expect(calculator("2x=(1+2+3)")).toBe("3");
    expect(calculator("2x=3+$1", { $: 100 })).toBe("2x=3+$1");
  });
});
