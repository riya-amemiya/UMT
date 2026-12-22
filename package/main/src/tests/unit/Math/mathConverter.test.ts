import { mathConverter } from "@/Math/mathConverter";

describe("mathConverter function", () => {
  // Test multiplication conversion
  test("should convert multiplication", () => {
    expect(mathConverter("1250*1250")).toBe("1500*1000+400*100+200*100+50*50");
    expect(mathConverter("1350*1350")).toBe(
      "1700*1000+600*100+400*100+200*100+50*50",
    );
    expect(mathConverter("1550*1550")).toBe(
      "2100*1000+1000*100+800*100+600*100+400*100+200*100+50*50",
    );
  });

  // Test exponentiation conversion
  test("should convert exponentiation", () => {
    expect(mathConverter("1250^2")).toBe("1500*1000+400*100+200*100+50*50");
    expect(mathConverter("1350^2")).toBe(
      "1700*1000+600*100+400*100+200*100+50*50",
    );
  });

  // Test cases where no conversion is needed
  test("should not convert when unnecessary", () => {
    expect(mathConverter("1250")).toBe("1250");
  });

  // Test cases with multiple operands
  test("should handle multiple operands", () => {
    expect(mathConverter("1250+1250")).toBe("1250+1250");
  });

  // Test invalid inputs
  test("should handle invalid input", () => {
    expect(mathConverter("abc")).toBe("abc");
  });

  // Test when primary value is missing
  test("should handle missing primary value", () => {
    expect(mathConverter("0*0")).toBe("0*0");
  });

  test("should stop once an expansion repeats", () => {
    expect(mathConverter("5*5")).toBe("5*5+0*0");
    expect(mathConverter("10*10")).toBe("10*10+0*0");
    expect(mathConverter("100*100")).toBe("100*100+0*0");
    expect(mathConverter("10^2")).toBe("10*10+0*0");
    expect(mathConverter("2000*2000")).toBe("3000*1000+1000*1000+0*0");
  });

  test("should expand the whole operand when it has decimals", () => {
    expect(mathConverter("12.5*12.5")).toBe("15*10+2.5*2.5");
    expect(mathConverter("12.5^2")).toBe("15*10+2.5*2.5");
    expect(mathConverter("1.25*1.25")).toBe("1.5*1+0.25*0.25");
    expect(mathConverter("1.25^2")).toBe("1.5*1+0.25*0.25");
  });

  test("should keep a remainder of 100 as a square", () => {
    expect(mathConverter("1100*1100")).toBe("1200*1000+100*100");
  });

  test("should return its own output unchanged", () => {
    for (const equation of ["5*5", "10^2", "1+5*5-3", "2000*2000"]) {
      const converted = mathConverter(equation);
      expect(mathConverter(converted)).toBe(converted);
    }
  });

  test("should only expand the exponent 2", () => {
    for (const equation of ["10^3", "10^1", "10^0", "10^2.5", "12^22"]) {
      expect(mathConverter(equation)).toBe(equation);
    }
    expect(mathConverter("12^2.0")).toBe("14*10+2*2");
    expect(mathConverter("12^02")).toBe("14*10+2*2");
  });

  test("should keep the text around an added square", () => {
    expect(mathConverter("1+5*5")).toBe("1+5*5+0*0");
    expect(mathConverter("12*12+1")).toBe("14*10+2*2+1");
    expect(mathConverter("12^2-1")).toBe("14*10+2*2-1");
    expect(mathConverter("12*12+12*12")).toBe("14*10+2*2+12*12");
    expect(mathConverter("+12^2")).toBe("+14*10+2*2");
    expect(mathConverter("2*(12^2)")).toBe("2*(14*10+2*2)");
    expect(mathConverter("2*(+12^2+1)")).toBe("2*(+14*10+2*2+1)");
    expect(mathConverter("x+12*12=150")).toBe("x+14*10+2*2=150");
    expect(mathConverter("x=12*12")).toBe("x=14*10+2*2");
    expect(mathConverter(" 1250^2 ")).toBe(" 1500*1000+400*100+200*100+50*50 ");
    expect(mathConverter("1  +  12*12  +  1")).toBe("1  +  14*10+2*2  +  1");
  });

  test("should not expand a square where a sum would change the value", () => {
    for (const equation of [
      "1-12*12",
      "1 - 12*12",
      "-12^2",
      "2/12*12",
      "x*12^2",
      "2^(1)*12*12",
      "2/+12*12",
      "2*(3)*+12*12",
      "(2)^+12*12",
      "1-+12*12",
      "1++12*12",
      "2/ + 12*12",
      "1e+12*12",
      "1.E+12*12",
      "1e12*12",
      "$12*12",
      ".12*12",
      "12*12*2",
      "12*12  *2",
      "12^2/2",
      "12^2^2",
      "12*12e2",
      "12*12x",
      "12*12(2)",
      "12.5*12.5.5",
    ]) {
      expect(mathConverter(equation)).toBe(equation);
    }
    expect(mathConverter("e+12*12")).toBe("e+14*10+2*2");
  });

  test("should only look at the first product", () => {
    expect(mathConverter("2*3+12*12")).toBe("2*3+12*12");
    expect(mathConverter("1-12*12+12*12")).toBe("1-12*12+12*12");
  });

  test("should stay fast for long digit sequences without an operator", () => {
    const digits = "0".repeat(100_000);
    expect(mathConverter(digits)).toBe(digits);
  });

  test("should stay fast for long runs of spaces", () => {
    const spaces = " ".repeat(100_000);
    expect(mathConverter(`1${spaces}+${spaces}5*5${spaces}+1`)).toBe(
      `1${spaces}+${spaces}5*5+0*0${spaces}+1`,
    );
  });
});
