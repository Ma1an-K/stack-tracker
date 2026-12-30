import type { CSSProperties, ReactNode } from 'react';
import type { PlayerStats } from '@/types/database';
import { PlayerChip } from '@/components/players/PlayerChip';
import { formatProfit } from '@/lib/settlement/format';
import { ordinal } from '@/lib/recap/recap';
import { cn } from '@/lib/utils';

interface PodiumProps {
  top: PlayerStats[];
  currency: string;
  myPlayerId?: string;
  onOpen: (stat: PlayerStats) => void;
  badgesFor: (playerId: string) => ReactNode;
  shiftFor: (playerId: string) => ReactNode;
}

const STEP = ['min-h-[8rem]', 'min-h-[6.5rem]', 'min-h-[5.5rem]'];

/** The top three, on steps: second, first, third. */
export function Podium({ top, currency, myPlayerId, onOpen, badgesFor, shiftFor }: PodiumProps) {
  return (
    <ol className="podium grid grid-cols-3 items-end gap-1.5" aria-label="Top three. Choose a player for head-to-head.">
      {top.map((stat, i) => (
        <li
          key={stat.player.id}
          data-flip={stat.player.id}
          style={{ '--d': `${(2 - i) * 170}ms` } as CSSProperties}
          className={cn('relative flex min-w-0 flex-col items-center', i === 0 ? 'order-2' : i === 1 ? 'order-1' : 'order-3')}
        >
          <button
            type="button"
            onClick={() => onOpen(stat)}
            aria-label={`${stat.player.name}, rank ${i + 1}, ${formatProfit(stat.netProfit, currency)}. Open head-to-head`}
            className="pressable flex w-full min-w-0 flex-col items-center rounded-xl pb-3 pt-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <PlayerChip id={stat.player.id} name={stat.player.name} size={i === 0 ? 84 : 62} className="podium-chip drop-shadow-[0_10px_14px_rgb(0_0_0/0.6)]" />
            <span className="podium-label mt-2.5 flex max-w-full items-center gap-1 font-semibold">
              <span className="truncate">{stat.player.id === myPlayerId ? 'You' : stat.player.name}</span>
              {shiftFor(stat.player.id)}
            </span>
            <span className={cn('podium-label whitespace-nowrap font-semibold tabular-nums', i === 0 ? 'text-base' : 'text-sm', stat.netProfit >= 0 ? 'profit' : 'loss')}>
              {formatProfit(stat.netProfit, currency)}
            </span>
          </button>
          <div className={cn('podium-step flex w-full flex-col items-center gap-1.5 rounded-t-lg pt-2.5', STEP[i])} data-first={i === 0 || undefined}>
            <span aria-hidden="true" className={cn('font-display leading-none', i === 0 ? 'text-[1.75rem] text-gold' : 'text-xl text-foreground/80')}>{ordinal(i + 1)}</span>
            {badgesFor(stat.player.id)}
          </div>
        </li>
      ))}
    </ol>
  );
}
