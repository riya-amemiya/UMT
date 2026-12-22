import { addition } from "@/Math/addition";
import { division } from "@/Math/division";
import { multiplication } from "@/Math/multiplication";
import { roundOf } from "@/Math/roundOf";
import { subtract } from "@/Math/subtract";

/**
Convert RGBA color values to HSLA color space
@param rgba Object containing r, g, b values (0-255) and optional a (0-1)
@returns {Object} HSLA values (h as 0-360, s and l as 0-100, a as 0-1)
@example rgbaToHsla({ r: 100, g: 100, b: 100, a: 1 }); // { h: 0, s: 0, l: 39.22, a: 1 }
*/
export const rgbaToHsla = ({
  r,
  g,
  b,
  a = 1,
}: {
  r: number;
  g: number;
  b: number;
  a?: number;
}): { h: number; s: number; l: number; a: number } => {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sum = addition(max, min);
  const diff = subtract(max, min);

  // Multiplying before the only division rounds exact halves correctly.
  const toHundredths = (numerator: number, denominator: number): number =>
    roundOf(division(multiplication(numerator, 100), denominator)) / 100;

  let h = 0;
  let s = 0;
  if (diff !== 0) {
    // Position on the hue circle in sixths, multiplied by diff
    let sector: number;
    if (max === r) {
      sector = addition(subtract(g, b), g < b ? multiplication(6, diff) : 0);
    } else if (max === g) {
      sector = addition(subtract(b, r), multiplication(2, diff));
    } else {
      sector = addition(subtract(r, g), multiplication(4, diff));
    }
    h = toHundredths(multiplication(sector, 60), diff);
    s = toHundredths(
      multiplication(diff, 100),
      subtract(255, Math.abs(subtract(sum, 255))),
    );
  }

  return {
    h,
    s,
    l: toHundredths(multiplication(sum, 100), 510),
    a,
  };
};
