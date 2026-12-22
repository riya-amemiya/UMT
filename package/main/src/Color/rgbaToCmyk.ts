import { division } from "@/Math/division";
import { multiplication } from "@/Math/multiplication";
import { roundOf } from "@/Math/roundOf";
import { subtract } from "@/Math/subtract";

/**
Convert RGBA color to CMYK color model
@param rgba Object containing r, g, b values (0-255) and optional a (0-1)
@returns {Object} CMYK values (c, m, y, k as percentages 0-100) and alpha channel
@example rgbaToCmyk({ r: 0, g: 0, b: 0, a: 1 }); // { c: 0, m: 0, y: 0, k: 100, a: 1 }
*/
export const rgbaToCmyk = ({
  r,
  g,
  b,
  a = 1,
}: {
  r: number;
  g: number;
  b: number;
  a?: number;
}): { c: number; m: number; y: number; k: number; a: number } => {
  // Multiplying before the only division rounds exact halves correctly.
  const toPercentage = (numerator: number, denominator: number): number =>
    roundOf(division(multiplication(numerator, 10_000), denominator)) / 100;

  const brightest = Math.max(r, g, b);
  // Black has no brightest channel to compare with and uses no ink.
  const toInk = (channel: number): number =>
    toPercentage(subtract(brightest, channel), brightest) || 0;

  return {
    c: toInk(r),
    m: toInk(g),
    y: toInk(b),
    k: toPercentage(subtract(255, brightest), 255),
    a,
  };
};
