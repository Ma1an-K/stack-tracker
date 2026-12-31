import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { Loader2, Share2, X } from 'lucide-react';
import { useAuthContext } from '@/contexts/AuthContext';
import { usePlayers } from '@/hooks/usePlayers';
import { useSessions } from '@/hooks/useSessions';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { BigMoney } from '@/components/gold/BigMoney';
import { GoldStage } from '@/components/gold/GoldStage';
import { useGoldScene } from '@/hooks/useGoldScene';
import { PlayerChip } from '@/components/players/PlayerChip';
import { buildRecap, listNames, ordinal } from '@/lib/recap/recap';
import { shareRecap } from '@/lib/recap/shareImage';
import { badgeArt } from '@/lib/badgeArt';
import { formatCurrency, formatProfit } from '@/lib/settlement/format';
import { hopChip } from '@/lib/gold/stage';
import { chipsAlong } from '@/lib/gold/chips';
import { sheet } from '@/lib/gold/shapes';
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

  const play = fresh && !skipped;
  const count = recap?.results.length ?? 0;
  const winnerAt = 350 + count * ROW_MS + 200;
  const restAt = winnerAt + 900;
  const swing = Math.max(1, ...(recap?.results.map((r) => Math.abs(r.profit)) ?? []));
  // Everyone's chip on the edge, best first. They land in the order the results come in, so the winner is last.
  const ledge = useRef<HTMLDivElement>(null);
  useGoldScene(
    'recap',
    (m) => {
      if (!ledge.current) return null;
      const box = m.box(ledge.current);
      return {
        edge: sheet(m.width, box.bottom),
        bottom: box.bottom,
        chips: chipsAlong(box, recap?.results.map((r) => r.player) ?? []).map((chip, i) => (play ? { ...chip, delay: 350 + (count - 1 - i) * ROW_MS } : chip)),
        light: { pale: [m.width * 0.3, 30], amber: [m.width + 20, box.bottom + 120] },
      };
    },
    [recap?.results.map((r) => r.player.id + r.player.name).join(), !recap && !loading],
  );
  const winners = recap?.winners.map((w) => w.player.id).join();
  const [announced, setAnnounced] = useState(!fresh);
  useEffect(() => {
    if (!winners || announced) return;
    const wait = setTimeout(() => {
      setAnnounced(true);
      winners.split(',').forEach(hopChip);
    }, play ? winnerAt : 0);
    return () => clearTimeout(wait);
  }, [winners, announced, play, winnerAt]);

  const delay = (ms: number) => (play ? { animationDelay: `${ms}ms` } : undefined);

  return createPortal(
    <div
      ref={scroller}
      role="dialog"
      aria-modal="true"
      aria-label="Session recap"
      data-play={play || undefined}
      onPointerDown={() => play && setSkipped(true)}
      className="recap fixed inset-0 overflow-x-hidden z-50 overflow-y-auto overscroll-contain bg-background"
    >
      <GoldStage scroller={scroller} shell={scroller} />
      <div data-page className="relative z-[1] mx-auto flex min-h-full w-full max-w-lg flex-col px-[1.375rem] pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <div className="on-gold flex items-center justify-between">
          <p>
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
            <div className="on-gold pt-2">
              <h1 className="page-title">That session isn't here</h1>
              <p className="mt-1">It may have been deleted.</p>
              <Button variant="ink" className="mt-5 h-[3.375rem] w-full text-base" onClick={close}>Back to sessions</Button>
              <div ref={ledge} aria-hidden="true" className="h-6" />
            </div>
          )
        ) : (
          <>
            <header className="on-gold pt-2">
              <div className="recap-winner" style={delay(winnerAt)}>
                <h1 className="page-title text-balance">
                  {recap.winners.length === 0
                    ? 'Everyone broke even'
                    : recap.winners.length === 1
                      ? `${recap.winners[0].player.name} wins the night`
                      : `${listNames(recap.winners.map((w) => w.player.name))} split the night`}
                </h1>
                {recap.winners.length > 0 && (
                  <p className="big-money-fit mt-4">
                    <BigMoney value={recap.winners[0].profit} currency={currency} signed waiting={!announced} />
                  </p>
                )}
              </div>
              <p className="mt-3 tabular-nums">
                {count} players put in {formatCurrency(recap.pot, currency)}
              </p>
              <div ref={ledge} aria-hidden="true" className="h-[3.75rem]" />
            </header>

            <ol className="space-y-1.5 pt-5" aria-label="Results, best first">
              {recap.results.map((r, i) => (
                <li
                  key={r.player.id}
                  className="recap-row grid min-h-[44px] grid-cols-[2.25rem_minmax(0,4.75rem)_1fr_5.25rem] items-center gap-2.5"
                  style={delay(350 + (count - 1 - i) * ROW_MS)}
                >
                  <PlayerChip id={r.player.id} name={r.player.name} size={36} />
                  <span className="truncate font-medium">{r.player.name}</span>
                  <span className="relative h-3" aria-hidden="true">
                    <span className="absolute inset-y-[-0.375rem] left-1/2 w-px bg-border" />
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
                  <h2 id="recap-changed" className="section-header">What changed</h2>
                  <ul className="mt-3 space-y-3">
                    {recap.moves.map((m) => (
                      <li key={m.player.id} className="flex min-h-[56px] items-center gap-3.5">
                        <span className="font-display grid w-14 shrink-0 place-items-center text-[1.75rem] leading-none">{ordinal(m.to)}</span>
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
                            <span className="block text-sm text-muted-foreground">{badge.badge.description}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {recap.transfers.length > 0 && (
                <section aria-labelledby="recap-settle">
                  <h2 id="recap-settle" className="section-header">Who pays who</h2>
                  <ul className="mt-2">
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

            <div className="action-bar mt-auto flex gap-2.5 !pb-[calc(env(safe-area-inset-bottom)+1rem)] after:hidden">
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
