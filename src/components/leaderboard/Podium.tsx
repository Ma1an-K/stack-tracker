import { useRef, type CSSProperties, type ReactNode } from 'react';
import type { PlayerStats } from '@/types/database';
import { useGoldScene } from '@/hooks/useGoldScene';
import { podiumDrops, steps } from '@/lib/gold/shapes';
import { formatHeadline } from '@/lib/gold/money';
import { formatProfit } from '@/lib/settlement/format';
import { ordinal } from '@/lib/recap/recap';
import { cn } from '@/lib/utils';

interface PodiumProps {
  top: PlayerStats[];
  /** Changes when the board shows another time frame. */
  frame: string;
  currency: string;
  myPlayerId?: string;
  onOpen: (stat: PlayerStats) => void;
  badgesFor: (playerId: string) => ReactNode;
  shiftFor: (playerId: string) => ReactNode;
}

/** Room above the first step for its chip. */
const HEADROOM = 100;
const SIZES = [82, 62, 62];

/**
 * The top three. The steps are the edge of the gold itself, as tall as each player's
 * profit, and the chips standing on them belong to the gold layer: this only writes on
 * them and makes each one a button.
 */
export function Podium({ top, frame, currency, myPlayerId, onOpen, badgesFor, shiftFor }: PodiumProps) {
  const list = useRef<HTMLOListElement>(null);
  const drops = podiumDrops(top.map((s) => s.netProfit));
  useGoldScene(
    `standings-${frame}`,
    (m) => {
      const el = list.current;
      if (!el) return null;
      const box = m.box(el);
      const blocks = [...el.children].map((li, i) => {
        const b = m.box(li);
        return { left: b.left, right: b.right, top: box.top + HEADROOM + drops[i] };
      });
      return {
        edge: steps(blocks, box.bottom),
        bottom: box.bottom,
        chips: top.map((stat, i) => ({
          id: stat.player.id,
          name: stat.player.name,
          x: (blocks[i].left + blocks[i].right) / 2,
          size: SIZES[i],
          delay: (top.length - 1 - i) * 90,
          hop: 660,
          give: (blocks[i].right - blocks[i].left) / 2.4,
        })),
        light: { pale: [m.width / 2, 130], amber: [m.width + 30, box.bottom - 30] },
      };
    },
    [top.map((s) => s.player.id + s.player.name).join(), drops.join()],
  );

  return (
    <ol ref={list} className="podium grid grid-cols-3 gap-1" aria-label="Top three. Choose a player for head-to-head.">
      {top.map((stat, i) => (
        <li key={i} className={cn('relative min-w-0 pb-3 text-center', i === 0 ? 'order-2' : i === 1 ? 'order-1' : 'order-3')} style={{ paddingTop: HEADROOM }}>
          <button
            type="button"
            onClick={() => onOpen(stat)}
            aria-label={`${stat.player.name}, rank ${i + 1}, ${formatProfit(stat.netProfit, currency)}. Open head-to-head`}
            className="absolute inset-0 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          />
          <div className="podium-text pointer-events-none relative px-1" style={{ transform: `translateY(${drops[i]}px)`, '--i': 2 - i } as CSSProperties}>
            <span aria-hidden="true" className={cn('font-display block pt-3.5 leading-none', i === 0 ? 'text-[2.1rem] text-gold' : 'text-2xl')}>{ordinal(i + 1)}</span>
            <span aria-hidden="true" className="mt-2 flex items-center justify-center gap-1 font-semibold">
              <span className="truncate">{stat.player.id === myPlayerId ? 'You' : stat.player.name}</span>
              {shiftFor(stat.player.id)}
            </span>
            <span aria-hidden="true" className={cn('block whitespace-nowrap text-[0.9375rem] font-semibold tabular-nums', stat.netProfit >= 0 ? 'profit' : 'loss')}>
              {formatHeadline(stat.netProfit, currency, true)}
            </span>
            <span className="pointer-events-auto mt-1.5 flex min-h-[2.25rem] justify-center">{badgesFor(stat.player.id)}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
