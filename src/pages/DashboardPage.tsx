import { useEffect, useMemo } from 'react';
import { useAuthContext } from '@/contexts/AuthContext';
import { HomegameStats, usePersonalStats } from '@/hooks/usePersonalStats';
import { usePlayers } from '@/hooks/usePlayers';
import { useSessions } from '@/hooks/useSessions';
import { useStaleWhileLoading } from '@/hooks/useStaleWhileLoading';
import { useLiveSession } from '@/contexts/LiveSessionContext';
import { Skeleton } from '@/components/ui/skeleton';
import { formatProfit } from '@/lib/settlement/format';
import { getIconSrc } from '@/lib/homegameIcons';
import { HomegameWithRole } from '@/types/database';
import { LiveSessionCard } from '@/components/sessions/LiveSessionCard';
import { RefreshingDot } from '@/components/common/RefreshingDot';
import { cn } from '@/lib/utils';
import { greeting } from '@/lib/greeting';
import { ordinal } from '@/lib/recap/recap';
import { FormCard, LastGameHero, LastGameRow, StartActions } from '@/components/home/HomeHero';
import { NoHomegameHome } from '@/components/home/NoHomegameHome';
import { GettingStartedCard } from '@/components/home/GettingStartedCard';
import { useGettingStarted } from '@/hooks/useGettingStarted';
import { useOpening } from '@/hooks/useOpening';
import { useTips } from '@/hooks/useTips';
import { Tip } from '@/components/tips/Tip';
import { InstallBanner } from '@/components/install/InstallBanner';
import { useTour, useTourOpen } from '@/contexts/TourContext';

export function DashboardPage() {
  const { homegame } = useAuthContext();
  const { maybeAutoOpen } = useTour();
  // Here rather than in either branch, so it covers both and a homegame switch
  // doesn't remount it into a second request.
  useEffect(() => {
    maybeAutoOpen();
  }, [maybeAutoOpen]);
  return homegame ? <HomegameDashboard /> : <NoHomegameHome />;
}

function HomegameDashboard() {
  const { profile, homegames, homegame, selectHomegame } = useAuthContext();
  const stats = usePersonalStats();
  const { liveSession } = useLiveSession();
  const { sessions, loading: sessionsLoading } = useSessions(homegame?.id);
  // Loads the roster, which is where chips get their names and colours.
  usePlayers(homegame?.id);
  const { checklist, sessionCount, onInviteShared } = useGettingStarted(homegame?.id);
  const tips = useTips();
  const tourOpen = useTourOpen();
  // sessionCount is only a number for owners. No one-time tip over the tour sheet.
  const showPlusTip = !tourOpen && !liveSession && (sessionCount ?? 0) >= 1 && tips.shouldShow('home-plus');

  const live = useMemo(() => ({ homegameStats: stats.homegameStats }), [stats.homegameStats]);
  const { data, isFirstLoad, isRefreshing } = useStaleWhileLoading(profile?.id ? `dash:${profile.id}` : null, live, stats.loading);
  const lastGames = useStaleWhileLoading(homegame ? `dash-sessions:${homegame.id}` : null, sessions, sessionsLoading);

  const currentStats = data.homegameStats.find((s) => s.homegame.id === homegame?.id);
  const lastGame = lastGames.data[0];
  const others = homegames.filter((hg) => hg.id !== homegame?.id);
  const currency = homegame?.currency || '$';

  // One main card: the game in progress, or the last one.
  const waiting = !liveSession && (isFirstLoad || lastGames.isFirstLoad);
  const hero = liveSession ? 'live' : waiting ? 'loading' : lastGame ? 'last' : 'none';
  const [opening] = useOpening(hero !== 'loading' && !isFirstLoad);

  return (
    <div className="space-y-4" data-open={opening}>
      <InstallBanner />
      <header className="flex items-end justify-between gap-3 pb-1">
        <h1 className="page-title min-w-0">
          {greeting()}, {profile?.display_name || profile?.username || 'welcome back'}
        </h1>
        <RefreshingDot show={isRefreshing} />
      </header>

      {homegame && checklist.visible && (
        <GettingStartedCard
          homegameId={homegame.id}
          homegameName={homegame.name}
          checklist={checklist}
          onInviteShared={onInviteShared}
        />
      )}

      {hero === 'live' && <LiveSessionCard />}
      {hero === 'loading' && <Skeleton className="h-[197px] w-full rounded-xl" />}
      {hero === 'last' && <LastGameHero session={lastGame} currency={currency} opening={opening} />}

      {!liveSession && <StartActions />}

      {showPlusTip && (
        <Tip anchor="new-button" title="Next game starts here" onDismiss={() => tips.markSeen('home-plus')}>
          Tap + to log another game. Your crew stays seated.
        </Tip>
      )}

      {hero === 'loading' && isFirstLoad && <Skeleton className="h-[86px] w-full rounded-xl" />}
      {currentStats && currentStats.stats.sessionsPlayed > 0 && <FormCard stats={currentStats} />}
      {hero === 'live' && lastGame && <LastGameRow session={lastGame} currency={currency} />}

      {others.length > 0 && (
        <section className="space-y-2 pt-3" aria-labelledby="hg-title">
          <h2 id="hg-title" className="px-1 text-sm font-medium text-muted-foreground">Your other homegames</h2>
          {others.map((hg) => (
            <HomegameCard
              key={hg.id}
              homegame={hg}
              stats={data.homegameStats.find((s) => s.homegame.id === hg.id)}
              onSelect={() => selectHomegame(hg.id)}
              loading={isFirstLoad}
            />
          ))}
        </section>
      )}
    </div>
  );
}

interface HomegameCardProps {
  homegame: HomegameWithRole;
  stats?: HomegameStats;
  onSelect: () => void;
  loading: boolean;
}

function HomegameCard({ homegame, stats, onSelect, loading }: HomegameCardProps) {
  const played = stats?.stats.sessionsPlayed ?? 0;
  const profit = stats?.stats.totalProfit ?? 0;
  return (
    <button
      onClick={onSelect}
      className="surface pressable flex w-full items-center gap-3 p-3 text-left hover:border-gold/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`Switch to ${homegame.name}`}
    >
      <img src={getIconSrc(homegame.icon_id)} alt="" className="h-11 w-11 shrink-0 rounded-[10px] object-cover" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{homegame.name}</span>
        {loading ? (
          <Skeleton className="mt-1 h-3 w-20" />
        ) : (
          <span className="block text-xs text-muted-foreground">
            {played > 0 && stats?.leaderboardPosition ? `You're ${ordinal(stats.leaderboardPosition)} of ${stats.totalPlayers}` : 'No sessions yet'}
          </span>
        )}
      </span>
      {played > 0 && (
        <span className={cn('text-sm font-semibold tabular-nums', profit >= 0 ? 'profit' : 'loss')}>{formatProfit(profit, homegame.currency)}</span>
      )}
      <span className="shrink-0 text-xs font-medium text-gold">Switch</span>
    </button>
  );
}
