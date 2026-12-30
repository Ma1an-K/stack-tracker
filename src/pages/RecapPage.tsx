import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { Crown, Loader2, Share2, X } from 'lucide-react';
import { useAuthContext } from '@/contexts/AuthContext';
import { usePlayers } from '@/hooks/usePlayers';
import { useSessions } from '@/hooks/useSessions';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/common/EmptyState';
import { CountUp } from '@/components/motion/CountUp';
import { PlayerChip } from '@/components/players/PlayerChip';
import { buildRecap, listNames, ordinal } from '@/lib/recap/recap';
import { shareRecap } from '@/lib/recap/shareImage';
import { badgeArt } from '@/lib/badgeArt';
import { formatCurrency, formatProfit } from '@/lib/settlement/format';
import { cn } from '@/lib/utils';

const ROW_MS = 170;

/**
 * How the night went. Straight after logging a Session it plays once, last place
 * first; opened later from the Session it is simply there.
 */
export function RecapPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fresh = !!(useLocation().state as { fresh?: boolean } | null)?.fresh;
  const { homegame } = useAuthContext();
  const { sessions, loading } = useSessions(homegame?.id);
  const { players, loading: playersLoading } = usePlayers(homegame?.id);
  const still = usePrefersReducedMotion();
  const [skipped, setSkipped] = useState(false);
  const [sharing, setSharing] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const currency = homegame?.currency || '$';

  const recap = useMemo(() => {
    const session = sessions.find((s) => s.id === id);
    return session && players.length > 0 ? buildRecap(session, sessions, players, homegame?.disabled_badges ?? []) : null;
  }, [sessions, players, id, homegame?.disabled_badges]);

  const close = () => navigate('/sessions', { replace: true, state: { expandLatest: true, expandSessionId: id } });

  const share = async () => {
    if (!recap || sharing) return;
    setSharing(true);
    try {
      await shareRecap(recap, homegame?.name ?? 'Home game', currency);
    } catch {
      toast({ title: "Couldn't make the picture", description: 'Try again.', variant: 'destructive' });
    } finally {
      setSharing(false);
    }
  };

  const play = fresh && !still && !skipped;
  const count = recap?.results.length ?? 0;
  const winnerAt = 350 + count * ROW_MS + 200;
  const restAt = winnerAt + 900;
  const swing = Math.max(1, ...(recap?.results.map((r) => Math.abs(r.profit)) ?? []));
  const delay = (ms: number) => (play ? { animationDelay: `${ms}ms` } : undefined);

  return createPortal(
    <div
      ref={scroller}
      role="dialog"
      aria-modal="true"
      aria-label="Session recap"
      data-play={play || undefined}
      onPointerDown={() => play && setSkipped(true)}
      className="recap fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-background"
    >
      <div className="mx-auto flex min-h-full w-full max-w-lg flex-col px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {recap ? format(parseISO(recap.session.date), 'EEEE d MMMM') : homegame?.name}
          </p>
          <Button variant="ghost" size="icon" className="-mr-2" onClick={close} aria-label="Close recap">
            <X className="!size-5" />
          </Button>
        </div>

        {!recap ? (
          loading || playersLoading ? (
            <div className="grid flex-1 place-items-center" role="status" aria-label="Loading">
              <Loader2 className="h-6 w-6 animate-spin text-gold" />
            </div>
          ) : (
            <EmptyState icon={Crown} title="That session isn't here" description="It may have been deleted." action={<Button onClick={close}>Back to sessions</Button>} />
          )
        ) : (
          <>
            <header className="recap-winner flex flex-col items-center pb-7 pt-3 text-center" style={delay(winnerAt)}>
              {recap.winners.length > 0 && (
                <>
                  <Crown className="recap-crown h-7 w-7 fill-gold/25 text-gold" style={delay(winnerAt + 260)} aria-hidden="true" />
                  <div className="mt-1.5 flex justify-center">
                    {recap.winners.map((w, i) => (
                      <PlayerChip key={w.player.id} id={w.player.id} name={w.player.name} size={recap.winners.length > 1 ? 96 : 124} className={cn('recap-chip', i > 0 && '-ml-6')} />
                    ))}
                  </div>
                </>
              )}
              <h1 className="font-display mt-4 text-[2.1rem] leading-tight">
                {recap.winners.length === 0
                  ? 'Everyone broke even'
                  : recap.winners.length === 1
                    ? `${recap.winners[0].player.name} wins the night`
                    : `${listNames(recap.winners.map((w) => w.player.name))} split the night`}
              </h1>
              {recap.winners.length > 0 && (
                <p className="font-display profit mt-1 text-[3.5rem] leading-none tabular-nums">
                  <CountUp
                    value={recap.winners[0].profit}
                    from={fresh ? 0 : undefined}
                    delay={play ? winnerAt + 150 : 0}
                    duration={play ? 800 : 0}
                    format={(v) => formatProfit(v, currency)}
                  />
                </p>
              )}
              <p className="mt-3 text-sm text-muted-foreground tabular-nums">
                {count} players put in {formatCurrency(recap.pot, currency)}
              </p>
            </header>

            <ol className="space-y-1" aria-label="Results, best first">
              {recap.results.map((r, i) => (
                <li
                  key={r.player.id}
                  className="recap-row grid min-h-[44px] grid-cols-[2.25rem_minmax(0,4.75rem)_1fr_5.25rem] items-center gap-2.5"
                  style={delay(350 + (count - 1 - i) * ROW_MS)}
                >
                  <PlayerChip id={r.player.id} name={r.player.name} size={36} />
                  <span className="truncate font-medium">{r.player.name}</span>
                  <span className="relative h-3" aria-hidden="true">
                    <span className="absolute inset-y-[-0.5rem] left-1/2 w-px bg-border" />
                    <span
                      className={cn('recap-bar absolute inset-y-0', r.profit >= 0 ? 'left-1/2 origin-left rounded-r-full bg-success' : 'right-1/2 origin-right rounded-l-full bg-destructive')}
                      style={{ width: `${(Math.abs(r.profit) / swing) * 50}%`, ...delay(420 + (count - 1 - i) * ROW_MS) }}
                    />
                  </span>
                  <span className={cn('text-right text-sm font-semibold tabular-nums', r.profit > 0 ? 'profit' : r.profit < 0 ? 'loss' : 'text-muted-foreground')}>
                    {formatProfit(r.profit, currency)}
                  </span>
                </li>
              ))}
            </ol>

            <div className="recap-rest space-y-8 pb-6 pt-8" style={delay(restAt)}>
              {(recap.moves.length > 0 || recap.earned.length > 0) && (
                <section aria-labelledby="recap-changed">
                  <h2 id="recap-changed" className="font-display text-xl">What changed</h2>
                  <ul className="mt-3 space-y-3">
                    {recap.moves.map((m) => (
                      <li key={m.player.id} className="flex min-h-[56px] items-center gap-3.5">
                        <span className="font-display grid w-14 shrink-0 place-items-center text-[1.75rem] leading-none text-gold">{ordinal(m.to)}</span>
                        <span className="text-[0.9375rem]">
                          <span className="font-semibold">{m.player.name}</span> moves up from {ordinal(m.from!)}
                          {m.passed.length > 0 && <>, past {listNames(m.passed.map((p) => p.name))}</>}
                        </span>
                      </li>
                    ))}
                    {recap.earned.map(({ player, badge }) => {
                      const art = badgeArt(badge);
                      return (
                        <li key={player.id + badge.badge.id} className="flex min-h-[56px] items-center gap-3.5">
                          <span className="grid h-14 w-14 shrink-0 place-items-center text-3xl">
                            {art ? <img src={art} alt="" className="h-14 w-14 object-contain" /> : badge.badge.emoji}
                          </span>
                          <span className="text-[0.9375rem]">
                            <span className="font-semibold">{player.name}</span> picks up {badge.badge.name}
                            <span className="block text-[0.8125rem] text-muted-foreground">{badge.badge.description}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {recap.transfers.length > 0 && (
                <section aria-labelledby="recap-settle">
                  <h2 id="recap-settle" className="font-display text-xl">Who pays who</h2>
                  <ul className="mt-2 divide-y divide-border/50">
                    {recap.transfers.map((t, i) => (
                      <li key={i} className="flex min-h-[56px] items-center gap-2.5 text-[0.9375rem]">
                        <PlayerChip id={t.from.id} name={t.from.name} size={30} />
                        <span className="min-w-0 flex-1 truncate">
                          <span className="font-medium">{t.from.name}</span> <span className="text-muted-foreground">pays</span> <span className="font-medium">{t.to.name}</span>
                        </span>
                        <span className="font-semibold tabular-nums">{formatCurrency(t.amount, currency)}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            <div className="sticky bottom-0 -mx-4 mt-auto flex gap-2.5 bg-gradient-to-t from-background from-80% to-transparent px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-6">
              <Button size="lg" variant="secondary" className="flex-1" onClick={close}>Done</Button>
              <Button size="lg" className="flex-[2]" onClick={share} disabled={sharing}>
                {sharing ? <Loader2 className="animate-spin" /> : <Share2 />}
                Share the result
              </Button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
