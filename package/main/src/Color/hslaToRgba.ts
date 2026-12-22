import { addition } from "@/Math/addition";
import { clamp } from "@/Math/clamp";
import { multiplication } from "@/Math/multiplication";
import { roundOf } from "@/Math/roundOf";
import { subtract } from "@/Math/subtract";

/**
Convert HSLA color values to RGBA color space
@param h Hue angle in degrees (0-360)
@param s Saturation percentage (0-100)
@param l Lightness percentage (0-100)
@param a Alpha value (0-1)
@returns {Object} RGBA values (r, g, b as 0-255 rounded to two decimals, a as 0-1)
@example hslaToRgba(120, 50, 50, 1) // { r: 63.75, g: 191.25, b: 63.75, a: 1 }
*/
export const hslaToRgba = (
  h: number,
  s: number,
  l: number,
  a = 1,
): { r: number; g: number; b: number; a: number } => {
  const wholeDegrees = Math.floor(h);
  const hue = addition(
    ((wholeDegrees % 360) + 360) % 360,
    subtract(h, wholeDegrees),
  );
  const saturation = clamp(s, 0, 100);
  const lightness = clamp(l, 0, 100);
  const darkness = subtract(100, lightness);

  // CSS Color defines a channel as
  //   l - s * min(l, 1 - l) * max(-1, min(k - 3, 9 - k, 1))
  // with k = (n + h / 30) mod 12. In degrees, the last factor is
  // -clamp(distance - 90, -30, 30) / 30, where distance is the one between the
  // hue and the hue opposite to the channel. Multiplying by 100 * 100 * 30
  // keeps every term free of divisions, and the final factor of
  // 255 * 100 / (100 * 100 * 30) = 17 / 200 gives hundredths.
  const toChannel = (channelHue: number): number => {
    const distance = Math.abs(
      subtract(180, Math.abs(subtract(hue, channelHue))),
    );
    const offset = multiplication(
      saturation,
      clamp(subtract(distance, 90), -30, 30),
    );
    const scaled =
      // Stryker disable next-line EqualityOperator: at 50 both formulas give the same value
      lightness <= 50
        ? multiplication(17, lightness, addition(3000, offset))
        : subtract(
            5_100_000,
            multiplication(17, darkness, subtract(3000, offset)),
          );
    return roundOf(scaled / 200) / 100;
  };

  return {
    r: toChannel(0),
    g: toChannel(120),
    b: toChannel(240),
    a: clamp(a, 0, 1),
  };
};
