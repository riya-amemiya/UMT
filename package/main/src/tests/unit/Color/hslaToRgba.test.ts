import { hslaToRgba } from "@/Color/hslaToRgba";

describe("hslaToRgba function", () => {
  it.each([
    [0, 100, 50, 1, { r: 255, g: 0, b: 0, a: 1 }],
    [120, 100, 50, 1, { r: 0, g: 255, b: 0, a: 1 }],
    [240, 100, 50, 1, { r: 0, g: 0, b: 255, a: 1 }],
    [60, 100, 50, 1, { r: 255, g: 255, b: 0, a: 1 }],
    [180, 100, 50, 1, { r: 0, g: 255, b: 255, a: 1 }],
    [300, 100, 50, 1, { r: 255, g: 0, b: 255, a: 1 }],
    [0, 0, 100, 1, { r: 255, g: 255, b: 255, a: 1 }],
    [0, 0, 0, 1, { r: 0, g: 0, b: 0, a: 1 }],
    [0, 100, 50, 0.5, { r: 255, g: 0, b: 0, a: 0.5 }],
  ])(
    "should convert HSLA(%i, %i%, %i%, %i) to RGBA",
    (h, s, l, a, expected) => {
      expect(hslaToRgba(h, s, l, a)).toEqual(expected);
    },
  );

  it.each([
    [0, 0, 0, { r: 0, g: 0, b: 0, a: 1 }],
    [360, 100, 100, { r: 255, g: 255, b: 255, a: 1 }],
    [0, 100, 50, { r: 255, g: 0, b: 0, a: 1 }],
  ])("should convert HSLA(%i, %i%, %i%) to RGBA", (h, s, l, expected) => {
    expect(hslaToRgba(h, s, l)).toEqual(expected);
  });

  it.each([
    [240, 100, 25, 1, { r: 0, g: 0, b: 127.5, a: 1 }],
    [120, 100, 25, 1, { r: 0, g: 127.5, b: 0, a: 1 }],
    [0, 100, 25, 1, { r: 127.5, g: 0, b: 0, a: 1 }],
    [60, 100, 25, 1, { r: 127.5, g: 127.5, b: 0, a: 1 }],
    [180, 100, 25, 1, { r: 0, g: 127.5, b: 127.5, a: 1 }],
    [300, 100, 25, 1, { r: 127.5, g: 0, b: 127.5, a: 1 }],
    [0, 0, 25, 1, { r: 63.75, g: 63.75, b: 63.75, a: 1 }],
  ])(
    "should convert HSLA(%i, %i%, %i%, %i) to RGBA",
    (h, s, l, a, expected) => {
      expect(hslaToRgba(h, s, l, a)).toEqual(expected);
    },
  );

  it("should keep the decimals of the hue", () => {
    expect(hslaToRgba(120.5, 100, 50)).toEqual({ r: 0, g: 255, b: 2.13, a: 1 });
  });

  it("should wrap hues outside of 0-360", () => {
    expect(hslaToRgba(480, 100, 50)).toEqual(hslaToRgba(120, 100, 50));
    expect(hslaToRgba(-120, 100, 50)).toEqual(hslaToRgba(240, 100, 50));
  });

  it.each([
    [0, 40.160_784_313_725_5, 50, ["g", "b"], 76.29],
    [60, 40, 20, ["r", "g"], 71.4],
    [120, 6, 28.137_254_901_960_78, ["r", "b"], 67.44],
    [180, 10, 1, ["g", "b"], 2.81],
    [240, 40.160_784_313_725_5, 50, ["r", "g"], 76.29],
    [300, 5, 6, ["r", "b"], 16.07],
    [360, 40.160_784_313_725_5, 50, ["g", "b"], 76.29],
  ] as const)(
    "should give equal channels at the sector border HSLA(%d, %d%, %d%)",
    (h, s, l, [first, second], expected) => {
      const color = hslaToRgba(h, s, l);
      expect(color[first]).toBe(expected);
      expect(color[second]).toBe(expected);
    },
  );

  it.each([
    [1, 2, 55, { r: 142.55, g: 138.03, b: 137.96 }],
    [15, 50, 40, { r: 153, g: 76.5, b: 51 }],
    [100, 30, 80, { r: 198.9, g: 219.3, b: 188.7 }],
    [200, 60, 30, { r: 30.6, g: 91.8, b: 122.4 }],
    [310, 59, 75, { r: 228.86, g: 153.64, b: 216.33 }],
    [120, 50, 50, { r: 63.75, g: 191.25, b: 63.75 }],
  ])(
    "should round the exact channels of HSLA(%d, %d%, %d%)",
    (h, s, l, expected) => {
      expect(hslaToRgba(h, s, l)).toEqual({ ...expected, a: 1 });
    },
  );

  it.each([[7.460_784_313_725_49], [10], [90]])(
    "should give equal channels for the gray of lightness %d%",
    (l) => {
      const { r, g, b } = hslaToRgba(0, 0, l);
      expect(r).toBeCloseTo(2.55 * l, 1);
      expect(g).toBe(r);
      expect(b).toBe(r);
    },
  );

  it("should wrap fractional and negative hues", () => {
    expect(hslaToRgba(361.9, 100, 50)).toEqual({ r: 255, g: 8.08, b: 0, a: 1 });
    expect(hslaToRgba(-0.5, 100, 50)).toEqual({ r: 255, g: 0, b: 2.13, a: 1 });
    expect(hslaToRgba(-1090, 50, 40)).toEqual(hslaToRgba(350, 50, 40));
  });

  it("should clamp saturation, lightness and alpha", () => {
    expect(hslaToRgba(0, 120, 50, 2)).toEqual(hslaToRgba(0, 100, 50, 1));
    expect(hslaToRgba(0, -20, 50, -1)).toEqual(hslaToRgba(0, 0, 50, 0));
    expect(hslaToRgba(0, 50, 120)).toEqual(hslaToRgba(0, 50, 100));
    expect(hslaToRgba(0, 50, -20)).toEqual(hslaToRgba(0, 50, 0));
  });
});
