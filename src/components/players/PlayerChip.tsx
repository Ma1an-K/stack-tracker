import type { CSSProperties } from 'react';
import { CHIP_FONT, CHIP_FONT_WEIGHT, CHIP_INK, CHIP_TEXT_SIZE, chipArt } from '@/lib/chipArt';
import { CLAYS, chipOf, initialsOf, useRosterVersion, type ClayName } from '@/lib/playerChips';
import { cn } from '@/lib/utils';

interface PlayerChipProps {
  id: string;
  /** Falls back to the loaded roster's name. */
  name?: string;
  size?: number;
  className?: string;
  /** Show this chip instead of the Player's own: a preview. */
  clay?: ClayName;
}

/** A Player's poker chip. Decorative: always show the name beside it, or label the parent. */
export function PlayerChip({ id, name, size = 36, className, clay: preview }: PlayerChipProps) {
  useRosterVersion();
  const own = chipOf(id, name);
  const chip = { name: own.name, clay: CLAYS.find((c) => c.name === preview) ?? own.clay };
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" className={cn('player-chip shrink-0', className)}>
      <circle cx="24" cy="24" r="21" fill="#0c0b0a" stroke={chip.clay.rim} strokeWidth="4" />
      <image href={chipArt(chip.clay.name, size)} width="48" height="48" />
      <text x="24" y="24.4" textAnchor="middle" dominantBaseline="central" fill={CHIP_INK} fontFamily={CHIP_FONT} fontSize={CHIP_TEXT_SIZE} fontWeight={CHIP_FONT_WEIGHT}>
        {initialsOf(chip.name)}
      </text>
    </svg>
  );
}

/** Overlapping chips for "who was there". */
export function ChipRow({ ids, size = 28, max = 7, className }: { ids: string[]; size?: number; max?: number; className?: string }) {
  const shown = ids.length > max ? ids.slice(0, max - 1) : ids;
  const more = ids.length - shown.length;
  return (
    <span className={cn('flex items-center', className)} aria-hidden="true">
      {shown.map((id, i) => (
        <span key={id} className="open-deal rounded-full ring-2 ring-card" style={{ '--d': `${240 + i * 45}ms`, marginLeft: i ? -size * 0.12 : 0, zIndex: shown.length - i, position: 'relative' } as CSSProperties}>
          <PlayerChip id={id} size={size} className="block" />
        </span>
      ))}
      {more > 0 && <span className="ml-1.5 text-xs font-medium tabular-nums text-muted-foreground">+{more}</span>}
    </span>
  );
}
