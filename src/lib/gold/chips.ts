import type { Box, ChipSpot } from './stage';

const CHIP = 42;

/** Chips in a row along the ledge, closing up when there are too many for the width. */
export function chipsAlong(ledge: Box, people: { id: string; name?: string }[], most = 9): ChipSpot[] {
  const row = people.slice(0, most);
  const gap = Math.min(CHIP + 4, (ledge.width - CHIP) / Math.max(1, row.length - 1));
  return row.map(({ id, name }, i) => ({ id, name, size: CHIP, x: ledge.left + CHIP / 2 + i * gap, delay: i * 55, hop: 420 }));
}
