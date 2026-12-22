import { gcd } from "@/Math/gcd";

describe("gcd function", () => {
  test("two positive integers", () => {
    expect(gcd(56, 48)).toBe(8);
    expect(gcd(12, 18)).toBe(6);
    expect(gcd(48, 18)).toBe(6);
  });

  test("more than two positive integers", () => {
    expect(gcd(56, 48, 32)).toBe(8);
    expect(gcd(56, 48, 32, 24)).toBe(8);
    expect(gcd(12, 18, 24)).toBe(6);
  });

  test("contains zero", () => {
    expect(gcd(56, 0)).toBe(56);
    expect(gcd(0, 56)).toBe(56);
    expect(gcd(0, 0)).toBe(0);
  });

  test("contains one", () => {
    expect(gcd(56, 1)).toBe(1);
    expect(gcd(1, 56)).toBe(1);
    expect(gcd(1, 1)).toBe(1);
  });

  test("contains negative numbers", () => {
    expect(gcd(-56, 48)).toBe(8);
    expect(gcd(56, -48)).toBe(8);
    expect(gcd(-56, -48)).toBe(8);
    expect(gcd(-56, 48, -32)).toBe(8);
  });

  test("handles decimal numbers", () => {
    expect(gcd(2.5, 1.5)).toBe(0.5);
    expect(gcd(3.6, 2.4)).toBe(1.2);
    expect(gcd(1.2, 0.8)).toBe(0.4);
  });

  test("handles large numbers", () => {
    expect(gcd(1_000_000, 500_000)).toBe(500_000);
    expect(gcd(123_456_789, 987_654_321)).toBe(9);
    expect(gcd(Number.MAX_SAFE_INTEGER, 999)).toBe(1);
  });

  test("handles edge cases", () => {
    expect(gcd(1, 2)).toBe(1);
    expect(gcd(2, 3)).toBe(1);
    expect(gcd(7, 11)).toBe(1);
  });

  test("handles same numbers", () => {
    expect(gcd(42, 42)).toBe(42);
    expect(gcd(100, 100, 100)).toBe(100);
  });

  test("handles small numbers", () => {
    expect(gcd(2, 4)).toBe(2);
    expect(gcd(3, 9)).toBe(3);
    expect(gcd(5, 25)).toBe(5);
  });

  test("a zero argument does not hide additional numbers", () => {
    expect(gcd(0, 6, 4)).toBe(2);
    expect(gcd(6, 0, 4)).toBe(2);
    expect(gcd(0, 0, 4)).toBe(4);
    expect(gcd(0, 2.5, 7)).toBe(0.5);
    expect(gcd(2.4, 0, -3)).toBe(0.6);
  });

  test("a decimal after two integers is scaled exactly", () => {
    expect(gcd(3, 6, 0.1, 9)).toBe(0.1);
    expect(gcd(12, 18, 0.3, 6)).toBe(0.3);
  });

  test("handles integer-valued floats", () => {
    expect(gcd(12.0, 18.0)).toBe(6);
    expect(gcd(12.0, 18.0, 24.0)).toBe(6);
  });

  test("keeps decimal gcd exact including mixed integers", () => {
    expect(gcd(0.5, 0.25)).toBe(0.25);
    expect(gcd(0.1, 0.3)).toBe(0.1);
    expect(gcd(2, 0.5)).toBe(0.5);
    expect(gcd(1.5, 2.5, 3)).toBe(0.5);
    expect(gcd(1.2, 1.8, 2.4)).toBe(0.6);
    expect(gcd(12, 18, 1.2)).toBe(1.2);
  });

  test("zero with non-finite returns the non-finite value", () => {
    expect(gcd(0, Number.NaN)).toBeNaN();
    expect(gcd(Number.NaN, 0)).toBeNaN();
    expect(gcd(0, Number.NEGATIVE_INFINITY)).toBe(Number.POSITIVE_INFINITY);
    expect(gcd(Number.POSITIVE_INFINITY, 0)).toBe(Number.POSITIVE_INFINITY);
  });

  test("handles numbers that print with an exponent", () => {
    expect(gcd(1e-7, 2e-7)).toBe(1e-7);
    expect(gcd(0.3, 1.5e-20)).toBe(1.5e-20);
    expect(gcd(1.5e-30, 2.5e-30)).toBe(5e-31);
  });

  test("returns NaN when a non-zero value is compared with a non-finite value", () => {
    expect(gcd(12, Number.NaN)).toBeNaN();
    expect(gcd(Number.NaN, 2)).toBeNaN();
    expect(gcd(Number.NaN, Number.NaN)).toBeNaN();
    expect(gcd(12, 18, Number.NaN)).toBeNaN();
    expect(gcd(12, 18, Number.NaN, 6)).toBeNaN();
    expect(gcd(12, Number.POSITIVE_INFINITY)).toBeNaN();
    expect(gcd(Number.POSITIVE_INFINITY, 2.5)).toBeNaN();
    expect(gcd(2.5, Number.NEGATIVE_INFINITY)).toBeNaN();
  });
});
