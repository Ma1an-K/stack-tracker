import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { format, parseISO } from 'date-fns';
import { BigMoney } from '@/components/gold/BigMoney';
import { at } from '@/lib/gold/at';
import type { SessionDataPoint } from '@/hooks/usePersonalStats';
import { useGoldScene } from '@/hooks/useGoldScene';
import { line, sheet } from '@/lib/gold/shapes';
import type { Player } from '@/types/database';
import { formatProfit } from '@/lib/settlement/format';

const CHIP = 40;
/** Room above the line for the chip, and below its lowest point. */
const ABOVE = CHIP + 6;
const BELOW = 6;

interface StatsHeroProps {
  history: SessionDataPoint[];
  total: number;
  sessions: number;
  currency: string;
  me?: Player;
  opening: boolean;
}


/**
 * Your running profit. The gold's edge is the line itself: your chip rolls out the whole
 * history when the page opens, and drags back along it to any game.
 */
export function StatsHero({ history, total, sessions, currency, me, opening }: StatsHeroProps) {
  const plot = useRef<HTMLDivElement>(null);
  const hasLine = history.length > 1;
  const last = history.length - 1;
  /** The game being looked at while dragging. */
  const [held, setHeld] = useState<number | null>(null);
  /** The game the opening ride has reached; null once it has arrived. */
  const [riding, setRiding] = useState<number | null>(null);

  const values = history.map((h) => h.cumProfit);
  const top = Math.max(0, ...values);
  const span = Math.max(1, top - Math.min(0, ...values));
  /** 0 at the top of the plot, 1 at the bottom. */
  const depth = (value: number) => (top - value) / span;

  useGoldScene(
    hasLine ? 'stats' : 'stats-first',
    (m) => {
      if (!plot.current) return null;
      const box = m.box(plot.current);
      const chip = (x: number) => (me ? [{ id: me.id, name: me.name, size: CHIP, x, hop: 300, give: 18 }] : []);
      const light = { pale: [10, 0] as [number, number], amber: [m.width + 30, box.top + 40] as [number, number] };
      if (!hasLine) return { edge: sheet(m.width, box.bottom), bottom: box.bottom, chips: chip(box.left + CHIP / 2), light };
      const from = box.left + 2;
      const to = box.right - CHIP / 2;
      const height = box.height - ABOVE - BELOW;
      const y = (value: number) => box.top + ABOVE + depth(value) * height;
      const x = (i: number) => from + ((to - from) * i) / last;
      return {
        edge: line(values.map((v, i) => [x(i), y(v)] as const)),
        bottom: box.bottom,
        chips: chip(x(held ?? last)),
        light,
        ride: me && {
          chip: me.id, from, to, level: y(0),
          onMove: (progress: number) => setRiding(progress < 1 ? Math.round(progress * last) : null),
        },
      };
    },
    [me?.id, me?.name, held, values.join()],
  );

  const index = held ?? riding ?? last;
  const shown = hasLine ? history[index].cumProfit : total;

  const pick = (clientX: number) => {
    const box = plot.current?.getBoundingClientRect();
    if (!box) return;
    const reach = (clientX - box.left - 2) / (box.width - CHIP / 2 - 2);
    setHeld(Math.max(0, Math.min(last, Math.round(reach * last))));
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pick(e.clientX);
  };
  const letGo = () => setHeld(null);
  const onKeyDown = (e: KeyboardEvent) => {
    const now = held ?? last;
    const next = { ArrowLeft: now - 1, ArrowDown: now - 1, ArrowRight: now + 1, ArrowUp: now + 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setHeld(Math.max(0, Math.min(last, next)));
  };

  const night = held === null ? null : history[held];
  return (
    <section className="on-gold" aria-labelledby="stats-title">
      <div className="gold-in flex justify-between font-semibold">
        <h2 id="stats-title" className="text-base tracking-normal">Lifetime profit</h2>
        <span className="tabular-nums">{night ? `Game ${held! + 1} of ${history.length}` : `${sessions} session${sessions === 1 ? '' : 's'}`}</span>
      </div>
      <p className="gold-in big-money-fit mt-3" style={at(1)}>
        <BigMoney value={shown} currency={currency} signed waiting={hasLine && opening && riding === null && held === null} quick={held !== null || riding !== null} />
      </p>
      <p className="gold-in mt-3" style={at(2)}>
        {night
          ? `${format(parseISO(night.date), 'MMM d')}, ${formatProfit(night.profit, currency)} that night`
          : total >= 0 ? "You're up. Nicely played." : 'Keep grinding.'}
      </p>
      <div
        ref={plot}
        className={hasLine ? 'relative -mt-2 h-[9.5rem] cursor-ew-resize touch-pan-y select-none rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ring' : 'h-14'}
        {...(hasLine && {
          role: 'slider',
          tabIndex: 0,
          'aria-label': 'Profit after each game',
          'aria-valuemin': 1,
          'aria-valuemax': history.length,
          'aria-valuenow': (held ?? last) + 1,
          'aria-valuetext': `Game ${(held ?? last) + 1} of ${history.length}, ${formatProfit(history[held ?? last].cumProfit, currency)}`,
          onPointerDown,
          onPointerMove: (e: PointerEvent) => held !== null && pick(e.clientX),
          onPointerUp: letGo,
          onPointerCancel: letGo,
          onBlur: letGo,
          onKeyDown,
        })}
      >
        {hasLine && <span aria-hidden="true" className="even-line" style={{ top: `calc(${ABOVE}px + (100% - ${ABOVE + BELOW}px) * ${depth(0)})` }}>Even</span>}
      </div>
      {hasLine && (
        <div aria-hidden="true" className="row-in flex justify-between pt-2 text-[0.8125rem] text-[hsl(32_10%_63%)]">
          <span>Game 1</span>
          <span>Drag along your line</span>
          <span>Game {history.length}</span>
        </div>
      )}
    </section>
  );
}
