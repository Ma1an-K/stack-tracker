import { useEffect, useMemo, type CSSProperties } from 'react';
import { ArrowLeftRight } from 'lucide-react';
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
import { RefreshingDot } from '@/components/common/RefreshingDot';
import { cn } from '@/lib/utils';
import { greeting } from '@/lib/greeting';
import { ordinal } from '@/lib/recap/recap';
import { FormRow, LastGameHero, LastGameRow, LiveHero, QuietHero, RowText } from '@/components/home/HomeHero';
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

  // The gold holds one thing: the game in progress, or the last one.
  const waiting = !liveSession && (isFirstLoad || lastGames.isFirstLoad);
  const hero = liveSession ? 'live' : waiting ? 'loading' : lastGame ? 'last' : 'none';
  const [opening] = useOpening(hero !== 'loading' && !isFirstLoad);

  return (
    <div className="px-1.5 md:px-0" data-open={opening}>
      <h1 className="sr-only">
        {greeting()}, {profile?.display_name || profile?.username || 'welcome back'}
      </h1>
      {hero === 'live' && <LiveHero currency={currency} />}
      {hero === 'last' && <LastGameHero key={lastGame.id} session={lastGame} currency={currency} />}
      {(hero === 'loading' || hero === 'none') && <QuietHero loading={hero === 'loading'} />}

      {showPlusTip && (
        <Tip anchor="new-button" title="Next game starts here" onDismiss={() => tips.markSeen('home-plus')}>
          Tap + to log another game. Your crew stays seated.
        </Tip>
      )}

      <div className="space-y-1 pt-3">
        <InstallBanner />
        {homegame && checklist.visible && (
          <GettingStartedCard
            homegameId={homegame.id}
            homegameName={homegame.name}
            checklist={checklist}
            onInviteShared={onInviteShared}
          />
        )}
        {hero === 'loading' && isFirstLoad && <Skeleton className="late-in h-14 w-full" />}
        {currentStats && currentStats.stats.sessionsPlayed > 0 && <FormRow stats={currentStats} />}
        {hero === 'live' && lastGame && <LastGameRow session={lastGame} currency={currency} />}

        {others.length > 0 && (
          <section aria-labelledby="hg-title">
            <h2 id="hg-title" className="rows-title row-in" style={{ '--i': 2 } as CSSProperties}>Your other homegames</h2>
            {others.map((hg, i) => (
              <HomegameRow
                key={hg.id}
                homegame={hg}
                stats={data.homegameStats.find((s) => s.homegame.id === hg.id)}
                onSelect={() => selectHomegame(hg.id)}
                loading={isFirstLoad}
                place={i + 3}
              />
            ))}
          </section>
        )}
        <RefreshingDot show={isRefreshing} />
      </div>
    </div>
  );
}

interface HomegameRowProps {
  homegame: HomegameWithRole;
  stats?: HomegameStats;
  onSelect: () => void;
  loading: boolean;
  place: number;
}

function HomegameRow({ homegame, stats, onSelect, loading, place }: HomegameRowProps) {
  const played = stats?.stats.sessionsPlayed ?? 0;
  const profit = stats?.stats.totalProfit ?? 0;
  return (
    <button onClick={onSelect} className="row-plain pressable row-in" style={{ '--i': place } as CSSProperties} aria-label={`Switch to ${homegame.name}`}>
      <img src={getIconSrc(homegame.icon_id)} alt="" className="h-10 w-10 shrink-0 rounded-[10px] object-cover" />
      <RowText
        title={homegame.name}
        detail={loading ? 'Loading' : played > 0 && stats?.leaderboardPosition ? `You're ${ordinal(stats.leaderboardPosition)} of ${stats.totalPlayers}` : 'No sessions yet'}
      />
      {played > 0 && (
        <span className={cn('font-semibold tabular-nums', profit >= 0 ? 'profit' : 'loss')}>{formatProfit(profit, homegame.currency)}</span>
      )}
      <ArrowLeftRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </button>
  );
}
