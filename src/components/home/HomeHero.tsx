import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { ChevronRight } from 'lucide-react';
import type { SessionWithPlayers } from '@/types/database';
import type { HomegameStats } from '@/hooks/usePersonalStats';
import { Button } from '@/components/ui/button';
import { CountUp } from '@/components/motion/CountUp';
import { ChipRow, PlayerChip } from '@/components/players/PlayerChip';
import { formatProfit } from '@/lib/settlement/format';
import { listNames, ordinal } from '@/lib/recap/recap';
import { cn } from '@/lib/utils';

const resultsOf = (session: SessionWithPlayers) =>
  session.session_players
    .map((sp) => ({ player: sp.player, profit: Number(sp.cash_out) - Number(sp.buy_in) }))
    .sort((a, b) => b.profit - a.profit);

/** Nothing live: the last game. */
export function LastGameHero({ session, currency, opening }: { session: SessionWithPlayers; currency: string; opening?: boolean }) {
  const results = resultsOf(session);
  const best = results[0]?.profit ?? 0;
  const winners = best > 0 ? results.filter((r) => r.profit === best) : [];
  return (
    <section className="surface overflow-hidden" aria-labelledby="hero-title">
      <Link to={`/recap/${session.id}`} className="block p-5 transition-colors hover:bg-accent/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
        <p className="text-[0.9375rem] text-muted-foreground">Last game, {formatDistanceToNow(parseISO(session.date), { addSuffix: true })}</p>
        <div className="mt-3 flex items-center gap-4">
          {winners[0] && <PlayerChip id={winners[0].player.id} name={winners[0].player.name} size={76} className="open-chip" />}
          <div className="min-w-0">
            <h2 id="hero-title" className="font-display text-[1.6rem] leading-tight">
              {winners.length === 0 ? 'Everyone broke even' : `${listNames(winners.map((w) => w.player.name))} won the night`}
            </h2>
            {winners[0] && <p className="font-display profit mt-0.5 text-[1.9rem] leading-none tabular-nums"><CountUp value={best} from={opening ? 0 : undefined} delay={200} duration={650} format={(v) => formatProfit(v, currency)} /></p>}
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <ChipRow ids={results.filter((r) => !winners.includes(r)).map((r) => r.player.id)} size={30} />
          <span className="flex items-center gap-1 text-sm font-medium text-gold">Recap <ChevronRight className="h-4 w-4" aria-hidden="true" /></span>
        </div>
      </Link>
    </section>
  );
}

/** The last game as one row, for when a live game has the main card. */
export function LastGameRow({ session, currency }: { session: SessionWithPlayers; currency: string }) {
  const [top] = resultsOf(session);
  if (!top) return null;
  return (
    <Link to={`/recap/${session.id}`} className="surface pressable flex min-h-[64px] items-center gap-3 px-4 py-2.5 hover:border-gold/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <PlayerChip id={top.player.id} name={top.player.name} size={38} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{top.profit > 0 ? `${top.player.name} won` : 'Everyone broke even'}</span>
        <span className="block text-xs text-muted-foreground">Last game, {formatDistanceToNow(parseISO(session.date), { addSuffix: true })}</span>
      </span>
      {top.profit > 0 && <span className="profit text-sm font-semibold tabular-nums">{formatProfit(top.profit, currency)}</span>}
      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}

/** Your running result and a bar for each of your last games: up is a win. */
export function FormCard({ stats }: { stats: HomegameStats }) {
  const nights = stats.sessionHistory.slice(-12);
  const swing = Math.max(1, ...nights.map((n) => Math.abs(n.profit)));
  const { currency } = stats.homegame;
  const wins = nights.filter((n) => n.profit > 0).length;
  return (
    <Link to="/my-stats" className="surface pressable block p-4 hover:border-gold/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[0.8125rem] text-muted-foreground">
            {stats.leaderboardPosition ? `You're ${ordinal(stats.leaderboardPosition)} of ${stats.totalPlayers}` : 'Your result'}
          </p>
          <p className={cn('font-display mt-1 text-[1.75rem] leading-none tabular-nums', stats.stats.totalProfit >= 0 ? 'profit' : 'loss')}>
            {formatProfit(stats.stats.totalProfit, currency)}
          </p>
        </div>
        {nights.length > 1 && (
          <div role="img" aria-label={`Your last ${nights.length} games: ${wins} won`} className="flex h-12 items-stretch gap-[5px]">
            {nights.map((n, i) => (
              <span key={n.sessionNumber} className="relative w-[7px]">
                <span
                  className={cn('open-bar absolute inset-x-0 rounded-[2px]', n.profit > 0 ? 'bottom-1/2 origin-bottom bg-success' : n.profit < 0 ? 'top-1/2 origin-top bg-destructive' : 'top-1/2 bg-muted-foreground')}
                  style={{ '--d': `${200 + i * 35}ms`, height: n.profit === 0 ? 2 : `max(3px, ${(Math.abs(n.profit) / swing) * 50}%)` } as CSSProperties}
                />
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}

/** Start a game now, or write up one that's over. */
export function StartActions() {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <Button asChild size="lg">
        <Link to="/live-session">Start live game</Link>
      </Button>
      <Button asChild size="lg" variant="secondary">
        <Link to="/new-session">Log a result</Link>
      </Button>
    </div>
  );
}

