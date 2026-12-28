/**
 * Decides whether white text reads better than black on a color, by the WCAG contrast formula.
 *
 * @param hex - The color, e.g. "#3b82f6".
 * @returns `true` if white has the higher contrast.
 */
export function needsWhiteText(hex: string): boolean {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  // Contrast with white and with black is equal at a luminance of 0.179.
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue < 0.179;
}
