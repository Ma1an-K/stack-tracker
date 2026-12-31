import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import type { SessionWithPlayers } from '@/types/database';
import { useGoldScene } from '@/hooks/useGoldScene';
import { at } from '@/lib/gold/at';
import { formatHeadline } from '@/lib/gold/money';
import { steps } from '@/lib/gold/shapes';

const NIGHTS = 8;

/** A Session's pot and who came out on top. */
function nightOf(session: SessionWithPlayers) {
  const pot = session.session_players.reduce((sum, sp) => sum + Number(sp.buy_in), 0);
  const [top] = [...session.session_players].sort((a, b) => Number(b.cash_out) - Number(b.buy_in) - (Number(a.cash_out) - Number(a.buy_in)));
  const winner = top && Number(top.cash_out) > Number(top.buy_in) ? top.player : null;
  return { id: session.id, date: parseISO(session.date), pot, winner };
}

/** The last few nights, oldest first: a step as tall as the pot, with the winner's chip on it. */
export function PotSkyline({ sessions, currency }: { /** Newest first. */ sessions: SessionWithPlayers[]; currency: string }) {
  const nights = sessions.slice(0, NIGHTS).map(nightOf).reverse();
  const biggest = Math.max(1, ...nights.map((n) => n.pot));
  const row = useRef<HTMLOListElement>(null);

  useGoldScene(
    'sessions',
    (m) => {
      if (!row.current) return null;
      const base = m.box(row.current).bottom;
      const boxes = [...row.current.querySelectorAll('[data-step]')].map(m.box);
      const seen = new Set<string>();
      // Newest first, so a player's own chip goes to their latest win and copies stand on the others.
      const chips = nights
        .map((n, i) => ({ ...n, box: boxes[i] }))
        .reverse()
        .flatMap(({ id, winner, box }, i) => {
          if (!winner || !box) return [];
          const first = !seen.has(winner.id);
          seen.add(winner.id);
          return [{
            id: first ? winner.id : `${winner.id}@${id}`,
            player: winner.id,
            name: winner.name,
            x: box.left + box.width / 2,
            size: Math.min(38, box.width),
            delay: 80 + i * 60,
            hop: 420,
            give: box.width / 3,
          }];
        });
      return {
        edge: steps(boxes, base, 10),
        bottom: base,
        chips,
        light: { pale: [m.width * 0.3, 30], amber: [m.width + 20, base + 90] },
      };
    },
    [nights.map((n) => `${n.id}${n.pot}${n.winner?.id}${n.winner?.name}`).join()],
  );

  return (
    <>
      <ol ref={row} aria-label="Pots, oldest first" className="mt-4 flex h-[10.5rem] items-end justify-center gap-1.5 sm:gap-2.5">
        {nights.map((n, i) => (
          <li key={n.id} data-step className="h-full max-w-[4.5rem] flex-1" style={{ height: 52 + (n.pot / biggest) * 72 }}>
            <Link
              to={`/recap/${n.id}`}
              aria-label={`${format(n.date, 'd MMMM')}, ${formatHeadline(n.pot, currency)} pot${n.winner ? `, ${n.winner.name} won` : ''}. Open the recap`}
              className="pressable flex h-full flex-col items-center justify-start rounded-t-[10px] pt-2.5 leading-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span className="row-in text-[0.9375rem] font-semibold tabular-nums" style={at(i)}>{format(n.date, 'd')}</span>
              <span className="row-in text-xs text-muted-foreground" style={at(i)}>{format(n.date, 'MMM')}</span>
            </Link>
          </li>
        ))}
      </ol>
      <p className="pt-3 text-center text-sm text-muted-foreground">Taller step, bigger pot. The winner is on top.</p>
    </>
  );
}
