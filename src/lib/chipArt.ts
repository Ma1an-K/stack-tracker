import type { ClayName } from './playerChips';

/**
 * The chip pictures: one frame in eighteen colourings, made to match the badges.
 * Two sizes each, so a list of small chips doesn't fetch the big ones.
 */
const files = import.meta.glob<string>('../assets/chips/*.webp', { eager: true, import: 'default' });

export function chipArt(clay: ClayName, size: number): string {
  return files[`../assets/chips/${clay}-${size > 48 ? 384 : 112}.webp`];
}

/** Initials over the artwork, on a 48-unit square. */
export const CHIP_INK = '#f6f1e7';
export const CHIP_TEXT_SIZE = 14.5;
export const CHIP_FONT = 'Inter, system-ui, sans-serif';
export const CHIP_FONT_WEIGHT = 700;
