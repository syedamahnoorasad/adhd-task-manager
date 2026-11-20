import { Injectable } from '@angular/core';
import paletteData from '../data/palette.json';

export interface PaletteColor {
  name: string;
  hex: string;
}

/**
 * How far sub-cards are lightened toward white (0 = none, 1 = pure white).
 * The top sub-card gets MIN_LIGHTEN so it never matches the category card; the
 * lowest-priority one gets MAX_LIGHTEN.
 */
const MIN_LIGHTEN = 0.25;
const MAX_LIGHTEN = 0.6;

const DARK_TEXT = '#111111';
const LIGHT_TEXT = '#ffffff';

@Injectable({ providedIn: 'root' })
export class ColorService {
  readonly palette: PaletteColor[] = paletteData;

  /** Category color by creation order. Wraps around after the 12th category. */
  getCategoryColor(categoryIndex: number): PaletteColor {
    const size = this.palette.length;
    return this.palette[((categoryIndex % size) + size) % size];
  }

  /**
   * The palette color used by the fewest of the given colors, the first one in palette order
   * if several tie. Gives a new card a shade no other card has, until all 12 are in use.
   */
  getLeastUsedColor(usedHexes: string[]): PaletteColor {
    const used = usedHexes.map((hex) => hex.toLowerCase());
    let best = this.palette[0];
    let bestCount = Infinity;
    for (const color of this.palette) {
      const count = used.filter((hex) => hex === color.hex.toLowerCase()).length;
      if (count < bestCount) {
        best = color;
        bestCount = count;
      }
    }
    return best;
  }

  /**
   * Background for a sub-card. Position 0 (top, highest priority) is already lighter
   * than the category color (MIN_LIGHTEN); each step down the list gets lighter still,
   * up to MAX_LIGHTEN at the bottom.
   */
  getTaskColor(baseHex: string, position: number, totalTasks: number): string {
    const step =
      totalTasks <= 1 ? 0 : Math.min(Math.max(position, 0), totalTasks - 1) / (totalTasks - 1);
    return this.mixWithWhite(baseHex, MIN_LIGHTEN + step * (MAX_LIGHTEN - MIN_LIGHTEN));
  }

  /** Picks dark or light text, whichever has the higher contrast against the background. */
  getTextColor(backgroundHex: string): string {
    const bg = this.relativeLuminance(backgroundHex);
    const contrastWithDark = this.contrast(bg, this.relativeLuminance(DARK_TEXT));
    const contrastWithLight = this.contrast(bg, this.relativeLuminance(LIGHT_TEXT));
    return contrastWithDark >= contrastWithLight ? DARK_TEXT : LIGHT_TEXT;
  }

  /** WCAG contrast ratio between a background and the text color chosen for it. */
  getContrastRatio(backgroundHex: string): number {
    const bg = this.relativeLuminance(backgroundHex);
    const text = this.relativeLuminance(this.getTextColor(backgroundHex));
    return this.contrast(bg, text);
  }

  private mixWithWhite(hex: string, amount: number): string {
    const [r, g, b] = this.hexToRgb(hex).map((c) => Math.round(c + (255 - c) * amount));
    return this.rgbToHex(r, g, b);
  }

  private contrast(luminanceA: number, luminanceB: number): number {
    const lighter = Math.max(luminanceA, luminanceB);
    const darker = Math.min(luminanceA, luminanceB);
    return (lighter + 0.05) / (darker + 0.05);
  }

  /** WCAG relative luminance. */
  private relativeLuminance(hex: string): number {
    const [r, g, b] = this.hexToRgb(hex).map((c) => {
      const channel = c / 255;
      return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  private hexToRgb(hex: string): [number, number, number] {
    const value = hex.replace('#', '');
    return [
      parseInt(value.slice(0, 2), 16),
      parseInt(value.slice(2, 4), 16),
      parseInt(value.slice(4, 6), 16),
    ];
  }

  private rgbToHex(r: number, g: number, b: number): string {
    return '#' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('');
  }
}
