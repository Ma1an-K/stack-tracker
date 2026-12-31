import { useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { ChevronRight } from 'lucide-react';
import type { SessionWithPlayers } from '@/types/database';
import { at } from '@/lib/gold/at';
import type { HomegameStats } from '@/hooks/usePersonalStats';
import { Button } from '@/components/ui/button';
import { BigMoney } from '@/components/gold/BigMoney';
import { PlayerChip } from '@/components/players/PlayerChip';
import { useLiveSession } from '@/contexts/LiveSessionContext';
import { useGoldScene } from '@/hooks/useGoldScene';
import { chipsAlong } from '@/lib/gold/chips';
import { sheet } from '@/lib/gold/shapes';
import type { Box, ChipSpot, Measure, Scene } from '@/lib/gold/stage';
import { formatProfit } from '@/lib/settlement/format';
import { listNames, ordinal } from '@/lib/recap/recap';
import { cn } from '@/lib/utils';


const resultsOf = (session: SessionWithPlayers) =>
  session.session_players
    .map((sp) => ({ player: sp.player, profit: Number(sp.cash_out) - Number(sp.buy_in) }))
    .sort((a, b) => b.profit - a.profit);

/** Home's gold: everything down to the ledge the chips stand on. */
const homeScene = (ledge: Box, { width }: Measure, chips: ChipSpot[]): Scene => ({
  edge: sheet(width, ledge.bottom),
  bottom: ledge.bottom,
  chips,
  light: { pale: [40, 20], amber: [width + 10, ledge.bottom + 118] },
});

const Ledge = ({ at: ref }: { at: RefObject<HTMLDivElement> }) => <div ref={ref} aria-hidden="true" className="h-[3.75rem]" />;

/** The gold at the top of Home while a game is running. */
export function LiveHero({ currency }: { currency: string }) {
  const { liveSession, totalBuyIn, seatedCount } = useLiveSession();
  const ledge = useRef<HTMLDivElement>(null);
  const seated = (liveSession?.players ?? []).filter((p) => p.cash_out === undefined).map((p) => ({ id: p.player_id }));
  useGoldScene(
    'home-live',
    (m) => ledge.current && homeScene(m.box(ledge.current), m, chipsAlong(m.box(ledge.current), seated)),
    [seated.map((s) => s.id).join()],
  );
  if (!liveSession) return null;

  return (
    <section className="on-gold" aria-labelledby="hero-title">
      <div className="gold-in flex justify-between font-semibold">
        <h2 id="hero-title" className="text-base tracking-normal">Live now</h2>
        <span>{seatedCount} of {liveSession.players.length} seated</span>
      </div>
      <p className="gold-in big-money-fit mt-3" style={at(1)}><BigMoney value={totalBuyIn} currency={currency} fromZero /></p>
      <p className="gold-in mt-3" style={at(2)}>bought in since {format(parseISO(liveSession.started_at), 'h:mm a')}</p>
      <Button asChild variant="ink" className="gold-in mt-4 h-[3.375rem] w-full text-base" style={at(3)}>
        <Link to="/live-session">Back to the table</Link>
      </Button>
      <Ledge at={ledge} />
    </section>
  );
}

/** Nothing live: who won the last game, and the way into the next one. */
export function LastGameHero({ session, currency }: { session: SessionWithPlayers; currency: string }) {
  const results = resultsOf(session);
  const best = results[0]?.profit ?? 0;
  const winners = best > 0 ? results.filter((r) => r.profit === best) : [];
  const [winner] = winners;
  const rest = results.filter((r) => r.player.id !== winner?.player.id).map((r) => r.player);
  const ledge = useRef<HTMLDivElement>(null);
  const seat = useRef<HTMLDivElement>(null);
  useGoldScene(
    'home-last',
    (m) => {
      if (!ledge.current) return null;
      const chips = chipsAlong(m.box(ledge.current), rest);
      if (winner && seat.current) {
        const s = m.box(seat.current);
        chips.unshift({ id: winner.player.id, name: winner.player.name, x: s.left + s.width / 2, y: s.top + s.height / 2, size: s.width });
      }
      return homeScene(m.box(ledge.current), m, chips);
    },
    [session.id, results.map((r) => r.player.id + r.player.name).join()],
  );

  return (
    <section className="on-gold" aria-labelledby="hero-title">
      <Link to={`/recap/${session.id}`} className="-mx-2 block rounded-2xl px-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <div className="gold-in flex justify-between font-semibold">
          <span>Last game, {formatDistanceToNow(parseISO(session.date), { addSuffix: true })}</span>
          <span className="flex items-center gap-0.5">Recap <ChevronRight className="h-4 w-4" aria-hidden="true" /></span>
        </div>
        <div className="gold-in mt-5 flex min-h-[6rem] items-center gap-5" style={at(1)}>
          {winner && <div ref={seat} aria-hidden="true" className="h-[5.75rem] w-[5.75rem] shrink-0" />}
          <div className="min-w-0 flex-1">
            <h2 id="hero-title" className="font-display text-[1.7rem] leading-[1.1]">
              {winners.length === 0 ? 'Everyone broke even' : `${listNames(winners.map((w) => w.player.name))} won the night`}
            </h2>
            {winner && <p className="mt-2 text-[2.1rem]"><BigMoney value={best} currency={currency} signed fromZero /></p>}
          </div>
        </div>
      </Link>
      <StartActions />
      <Ledge at={ledge} />
    </section>
  );
}

/** Before there is a game to show: still loading, or nothing played yet. */
export function QuietHero({ loading }: { loading: boolean }) {
  const ledge = useRef<HTMLDivElement>(null);
  useGoldScene('home-quiet', (m) => ledge.current && homeScene(m.box(ledge.current), m, []), []);
  return (
    <section className="on-gold" aria-busy={loading || undefined} aria-label={loading ? 'Loading' : undefined}>
      {loading ? (
        <div className="late-in">
          <div className="ink-shade h-5 w-40" />
          <div className="mt-5 flex min-h-[6rem] items-center gap-5">
            <div className="ink-shade h-[5.75rem] w-[5.75rem] !rounded-full" />
            <div className="ink-shade h-16 w-44" />
          </div>
        </div>
      ) : (
        <>
          <h2 className="gold-in font-display text-[1.9rem] leading-tight">No games yet</h2>
          <p className="gold-in mt-1.5" style={at(1)}>Start one now, or write up one you have already played.</p>
        </>
      )}
      <StartActions />
      <div ref={ledge} aria-hidden="true" className="h-6" />
    </section>
  );
}

/** Start a game now, or write up one that's over. */
function StartActions() {
  return (
    <div className="gold-in mt-5 grid grid-cols-2 gap-2.5" style={at(3)}>
      <Button asChild variant="ink" className="h-[3.375rem] px-3 text-base">
        <Link to="/live-session">Start live game</Link>
      </Button>
      <Button asChild variant="inkQuiet" className="h-[3.375rem] px-3 text-base">
        <Link to="/new-session">Log a result</Link>
      </Button>
    </div>
  );
}

/** Two lines and an amount, on plain black. */
export function RowText({ title, detail }: { title: ReactNode; detail: ReactNode }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block truncate font-semibold">{title}</span>
      <span className="block truncate text-sm text-muted-foreground">{detail}</span>
    </span>
  );
}

/** The last game as one row, for when a live game has the gold. */
export function LastGameRow({ session, currency }: { session: SessionWithPlayers; currency: string }) {
  const [top] = resultsOf(session);
  if (!top) return null;
  return (
    <Link to={`/recap/${session.id}`} className="row-plain pressable row-in" style={at(1)}>
      <PlayerChip id={top.player.id} name={top.player.name} size={40} />
      <RowText
        title={top.profit > 0 ? `${top.player.name} won` : 'Everyone broke even'}
        detail={`Last game, ${formatDistanceToNow(parseISO(session.date), { addSuffix: true })}`}
      />
      {top.profit > 0 && <span className="profit font-semibold tabular-nums">{formatProfit(top.profit, currency)}</span>}
    </Link>
  );
}

/** Your place, your running result, and a bar for each of your last games: up is a win. */
export function FormRow({ stats }: { stats: HomegameStats }) {
  const nights = stats.sessionHistory.slice(-12);
  const swing = Math.max(1, ...nights.map((n) => Math.abs(n.profit)));
  const { currency } = stats.homegame;
  const wins = nights.filter((n) => n.profit > 0).length;
  return (
    <Link to="/my-stats" className="row-plain pressable row-in">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{stats.leaderboardPosition ? `You're ${ordinal(stats.leaderboardPosition)} of ${stats.totalPlayers}` : 'Your result'}</span>
        <span className={cn('block font-semibold tabular-nums', stats.stats.totalProfit >= 0 ? 'profit' : 'loss')}>{formatProfit(stats.stats.totalProfit, currency)}</span>
      </span>
      {nights.length > 1 && (
        <span role="img" aria-label={`Your last ${nights.length} games: ${wins} won`} className="flex h-12 items-stretch gap-1">
          {nights.map((n, i) => (
            <span key={n.sessionNumber} className="relative w-1.5">
              <span
                className={cn('open-bar absolute inset-x-0 rounded-[3px]', n.profit > 0 ? 'bottom-1/2 origin-bottom bg-success' : n.profit < 0 ? 'top-1/2 origin-top bg-destructive' : 'top-1/2 bg-muted-foreground')}
                style={{ '--d': `${330 + i * 30}ms`, height: n.profit === 0 ? 2 : `max(3px, ${(Math.abs(n.profit) / swing) * 50}%)` } as CSSProperties}
              />
            </span>
          ))}
        </span>
      )}
    </Link>
  );
}
