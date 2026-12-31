import { useMemo, useState, type CSSProperties } from 'react';
import { EditableChip } from '@/components/players/ChipPicker';
import { at } from '@/lib/gold/at';
import { PlayerChip } from '@/components/players/PlayerChip';
import { Link } from 'react-router-dom';
import { useOpening } from '@/hooks/useOpening';
import { useStaleWhileLoading } from '@/hooks/useStaleWhileLoading';
import { GoldLedge } from '@/components/gold/GoldLedge';
import { GoldSkeleton } from '@/components/gold/GoldSkeleton';
import { StatsHero } from '@/components/stats/StatsHero';
import { RowText } from '@/components/home/HomeHero';
import { formatHeadline } from '@/lib/gold/money';
import { RefreshingDot } from '@/components/common/RefreshingDot';
import { cn } from '@/lib/utils';
import { useAuthContext } from '@/contexts/AuthContext';
import { usePersonalStats, HomegameStats, RecentSession } from '@/hooks/usePersonalStats';
import { Button } from '@/components/ui/button';
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import { formatProfit, formatCurrency } from '@/lib/settlement/format';
import { format, parseISO, formatDistanceToNow } from 'date-fns';
import { PlayerBadges } from '@/components/badges/PlayerBadges';
import { ProfitChart } from '@/components/stats/ProfitChart';
import { useTips } from '@/hooks/useTips';
import { useTourOpen } from '@/contexts/TourContext';
import { usePlayerClaims } from '@/hooks/usePlayerClaims';
import { usePlayers } from '@/hooks/usePlayers';
import { Tip } from '@/components/tips/Tip';

export function MyStatsPage() {
  const { profile, homegames, homegame, isOwner } = useAuthContext();
  const tips = useTips();
  // One-time tips never show over the feature tour sheet.
  const tourOpen = useTourOpen();
  const stats = usePersonalStats();
  // myRequests covers every homegame; the current homegame's players scope it.
  const { myRequests, loading: claimsLoading } = usePlayerClaims(homegame?.id);
  const { players, loading: playersLoading } = usePlayers(homegame?.id);
  const fresh = useMemo(
    () => ({
      homegameStats: stats.homegameStats,
      recentSessions: stats.recentSessions,
      overallStats: stats.overallStats,
      allSessionHistory: stats.allSessionHistory,
    }),
    [stats.homegameStats, stats.recentSessions, stats.overallStats, stats.allSessionHistory]
  );
  const { data, isFirstLoad, isRefreshing } = useStaleWhileLoading(profile?.id ? `mystats:${profile.id}` : null, fresh, stats.loading);
  const { homegameStats, recentSessions, overallStats, allSessionHistory } = data;

  const [opening] = useOpening(!isFirstLoad);

  if (isFirstLoad) return <GoldSkeleton title="My stats" height="h-64" />;

  const hasClaimedPlayers = homegameStats.length > 0;
  const currencies = new Set(homegames.map((h) => h.currency || '$'));
  const cur = currencies.size === 1 ? [...currencies][0] : '';
  // Your chip runs along the line: the one from the homegame that's open, if you play in it.
  const me = (homegameStats.find((h) => h.homegame.id === homegame?.id) ?? homegameStats[0])?.player;
  const claimsReady = !claimsLoading && !playersLoading;
  const pendingRequest = claimsReady
    ? myRequests.find((r) => r.status === 'pending' && players.some((p) => p.id === r.player_id))
    : undefined;
  const pendingPlayerName = pendingRequest ? players.find((p) => p.id === pendingRequest.player_id)?.name : undefined;

  return (
    <div className="px-1.5 md:px-0" data-open={opening}>
      {!hasClaimedPlayers ? (
        <>
          <header className="on-gold">
            <h1 className="sr-only">My stats</h1>
            <h2 className="gold-in font-display text-[1.9rem] leading-tight">{pendingRequest ? 'Waiting for your host' : 'Claim your player first'}</h2>
            <p className="gold-in mt-1.5" style={at(1)}>
              {pendingRequest
                ? `You asked to be ${pendingPlayerName ?? 'a player'}. Your results show up here once the owner approves it.`
                : 'Find your name in Players and tap “This is me”. Once the owner approves it, your results show up here.'}
            </p>
            <Button asChild variant="ink" className="gold-in mt-5 h-[3.375rem] w-full text-base" style={at(2)}>
              <Link to="/players">Go to Players</Link>
            </Button>
          </header>
          <GoldLedge scene="stats-none" className="mb-5 h-6" />
          {homegame && !isOwner && claimsReady && !tourOpen && tips.shouldShow('mystats-member') && (
            <Tip onDismiss={() => tips.markSeen('mystats-member')}>
              {pendingRequest
                ? 'Your results show here once your host confirms your name.'
                : 'Claim your player: find your name in Players and tap “This is me”.'}
            </Tip>
          )}
        </>
      ) : (
        <>
          <h1 className="sr-only">My stats</h1>
          {overallStats ? (
            <StatsHero history={allSessionHistory} total={overallStats.totalProfit} sessions={overallStats.sessionsPlayed} currency={cur} me={me} opening={!!opening} />
          ) : (
            <GoldLedge scene="stats-none" className="h-6" />
          )}

          {overallStats && (
            <dl className="row-in pt-6" style={at(1)}>
              <div className="grid grid-cols-[minmax(30%,max-content)_minmax(30%,max-content)_1fr] gap-4">
                <Figure label="Average" value={formatHeadline(overallStats.avgProfit, cur, true)} good={overallStats.avgProfit >= 0} big />
                <Figure label="Best win" value={formatHeadline(overallStats.biggestWin, cur, true)} good big />
                <Figure label="Win rate" value={`${Math.round(overallStats.winRate)}%`} big />
              </div>
              <div className="mt-5 grid grid-cols-[repeat(3,minmax(22%,max-content))_1fr] gap-2">
                <Figure label="Bought in" value={formatHeadline(overallStats.totalBuyIn, cur)} />
                <Figure label="Std dev" value={formatHeadline(Math.round(overallStats.stdDev), cur)} />
                <Figure label="Best run" value={`${overallStats.longestWinStreak}W`} />
                <Figure label="Worst run" value={`${overallStats.longestLossStreak}L`} />
              </div>
            </dl>
          )}

          {recentSessions.length > 0 && (
            <section aria-labelledby="recent-title">
              <h2 id="recent-title" className="rows-title row-in !pt-7" style={at(2)}>Recent sessions</h2>
              {recentSessions.map((session, i) => (
                <SessionRow key={`${session.id}-${session.date}-${i}`} session={session} place={Math.min(i, 7) + 3} />
              ))}
            </section>
          )}

          <section aria-labelledby="homegames-title">
            <h2 id="homegames-title" className="rows-title !pt-7">By homegame</h2>
            {homegameStats.map((hgStats) => (
              <HomegameStatsCard key={hgStats.homegame.id} stats={hgStats} userId={profile?.id} />
            ))}
          </section>
          <RefreshingDot show={isRefreshing} />
        </>
      )}
    </div>
  );
}


function Figure({ label, value, good, big }: { label: string; value: string; good?: boolean; big?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-sm text-muted-foreground">{label}</dt>
      <dd className={cn('whitespace-nowrap font-semibold tabular-nums', big && 'text-lg', good === true && 'profit', good === false && 'loss')}>{value}</dd>
    </div>
  );
}

function SessionRow({ session, place }: { session: RecentSession; place: number }) {
  return (
    <div className="row-plain row-in" style={at(place)}>
      <RowText
        title={session.homegameName}
        detail={`${format(parseISO(session.date), 'MMM d')}, ${formatDistanceToNow(parseISO(session.date), { addSuffix: true })}`}
      />
      <span className="hidden items-center gap-1.5 text-sm text-muted-foreground sm:flex">
        <span className="tabular-nums">{formatCurrency(session.buyIn, session.currency)}</span>
        <ArrowRight className="h-3 w-3" aria-hidden="true" />
        <span className="tabular-nums">{formatCurrency(session.cashOut, session.currency)}</span>
      </span>
      <span className={cn('font-semibold tabular-nums', session.profit >= 0 ? 'profit' : 'loss')}>{formatProfit(session.profit, session.currency)}</span>
    </div>
  );
}

function HomegameStatsCard({ stats, userId }: { stats: HomegameStats; userId?: string }) {
  const { homegame, player, stats: playerStats, pendingSettlements, badges, sessionHistory } = stats;
  const isPositive = playerStats.totalProfit >= 0;

  // Settlement transfer tracking via localStorage
  const storageKey = `settlement_tracker_${userId}_${player.id}_${homegame.id}`;
  const [paidSet, setPaidSet] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return new Set(saved ? JSON.parse(saved) : []);
    } catch { return new Set(); }
  });

  const togglePaid = (key: string) => {
    setPaidSet(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      localStorage.setItem(storageKey, JSON.stringify([...next]));
      return next;
    });
  };

  const settlementKey = (s: typeof pendingSettlements[0]) =>
    `${s.from.id}_${s.to.id}_${Math.round(s.amount)}`;

  return (
    <article className="space-y-4 pb-6 pt-2">
      <div>
        <div className="flex items-center justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            <EditableChip id={player.id} name={player.name} mine size={44} />
            <div className="min-w-0">
              <span className="font-semibold">{homegame.name}</span>
              <p className="text-sm text-muted-foreground">Playing as {player.name}</p>
            </div>
          </div>
          <div className="text-right">
            <p className={cn('font-semibold tabular-nums', isPositive ? 'profit' : 'loss')}>
              {formatProfit(playerStats.totalProfit, homegame.currency)}
            </p>
            <p className="text-sm text-muted-foreground">{playerStats.sessionsPlayed} sessions</p>
          </div>
        </div>
      </div>

        <dl className="space-y-3">
          <div className="grid grid-cols-[repeat(3,minmax(22%,max-content))_1fr] gap-2">
            <Figure label="Average" value={formatHeadline(Math.round(playerStats.avgProfit), homegame.currency, true)} good={playerStats.avgProfit >= 0} />
            <Figure label="Best win" value={formatHeadline(Math.round(playerStats.biggestWin), homegame.currency, true)} good />
            {playerStats.sessionsPlayed >= 2 && <Figure label="Win rate" value={`${Math.round(playerStats.winRate)}%`} />}
            {playerStats.sessionsPlayed >= 2 && <Figure label="Std dev" value={formatHeadline(Math.round(playerStats.stdDev), homegame.currency)} />}
          </div>
          {playerStats.sessionsPlayed >= 2 && (
            <div className="grid grid-cols-[repeat(3,minmax(22%,max-content))_1fr] gap-2">
              <Figure label="Best run" value={`${playerStats.longestWinStreak}W`} />
              <Figure label="Worst run" value={`${playerStats.longestLossStreak}L`} />
            </div>
          )}
        </dl>

        {/* Mini profit chart */}
        {sessionHistory.length >= 2 && (
          <div className="-mx-1">
            <ProfitChart data={sessionHistory} currency={homegame.currency} height={100} />
          </div>
        )}

        {/* Badges */}
        {badges && badges.length > 0 && (
          <div>
            <p className="mb-2 text-sm text-muted-foreground">Badges</p>
            <PlayerBadges badges={badges} currency={homegame.currency} size="md" />
          </div>
        )}

        {/* Settlements with transfer tracking */}
        {pendingSettlements.length > 0 && (
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <p className="font-semibold">Settle up</p>
              <p className="text-xs text-muted-foreground">Ticks are saved on this device only</p>
            </div>
            <div className="space-y-2">
              {pendingSettlements.map((settlement, idx) => {
                const isOwing = settlement.from.id === player.id;
                const key = settlementKey(settlement);
                const done = paidSet.has(key);
                return (
                  <div
                    key={idx}
                    className={cn(
                      'flex min-h-[56px] items-center justify-between gap-2 text-sm transition-opacity',
                      done && 'opacity-60'
                    )}
                  >
                    <PlayerChip id={isOwing ? settlement.to.id : settlement.from.id} name={isOwing ? settlement.to.name : settlement.from.name} size={32} className={cn(done && 'grayscale')} />
                    <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
                      <span className={`font-medium whitespace-nowrap ${done ? 'text-muted-foreground' : isOwing ? 'loss' : 'profit'}`}>
                        {isOwing ? 'Pay' : 'Receive from'}
                      </span>
                      <span className="font-semibold truncate">
                        {isOwing ? settlement.to.name : settlement.from.name}
                      </span>
                      <span className={`font-bold tabular-nums ${done ? 'text-muted-foreground' : isOwing ? 'loss' : 'profit'}`}>
                        {formatCurrency(settlement.amount, homegame.currency)}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => togglePaid(key)}
                      aria-pressed={done}
                      className={cn('shrink-0 gap-1.5 text-xs', done ? 'text-muted-foreground' : isOwing ? 'loss' : 'profit')}
                    >
                      {done
                        ? <><CheckCircle2 className="h-3.5 w-3.5" /> Done</>
                        : <><Circle className="h-3.5 w-3.5" /> {isOwing ? 'Mark sent' : 'Mark received'}</>
                      }
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
    </article>
  );
}
