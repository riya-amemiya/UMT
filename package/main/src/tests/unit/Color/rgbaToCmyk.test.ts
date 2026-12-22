import { rgbaToCmyk } from "@/Color/rgbaToCmyk";

describe("rgbaToCmyk", () => {
  it.each([
    [
      { r: 255, g: 255, b: 255, a: 1 },
      { c: 0, m: 0, y: 0, k: 0, a: 1 },
    ],
    [
      { r: 0, g: 0, b: 0, a: 1 },
      { c: 0, m: 0, y: 0, k: 100, a: 1 },
    ],
    [
      { r: 255, g: 0, b: 0, a: 0.5 },
      { c: 0, m: 100, y: 100, k: 0, a: 0.5 },
    ],
    [
      { r: 0, g: 255, b: 0, a: 0.7 },
      { c: 100, m: 0, y: 100, k: 0, a: 0.7 },
    ],
    [
      { r: 0, g: 0, b: 255, a: 0.3 },
      { c: 100, m: 100, y: 0, k: 0, a: 0.3 },
    ],
    [
      { r: 255, g: 255, b: 255 },
      { c: 0, m: 0, y: 0, k: 0, a: 1 },
    ],
  ])("should convert RGBA(%o) to CMYK", (input, expected) => {
    expect(rgbaToCmyk(input)).toEqual(expected);
  });

  it.each([
    [
      { r: 0, g: 4, b: 128 },
      { c: 100, m: 96.88, y: 0, k: 49.8, a: 1 },
    ],
    [
      { r: 1, g: 32, b: 0 },
      { c: 96.88, m: 0, y: 100, k: 87.45, a: 1 },
    ],
    [
      { r: 160, g: 32, b: 1 },
      { c: 0, m: 80, y: 99.38, k: 37.25, a: 1 },
    ],
  ])("should round exact halves of RGBA(%o) up", (input, expected) => {
    expect(rgbaToCmyk(input)).toEqual(expected);
  });
});
