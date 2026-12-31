import { useAuthContext } from '@/contexts/AuthContext';
import { usePlayers } from '@/hooks/usePlayers';
import { useSessions } from '@/hooks/useSessions';
import { useStaleWhileLoading } from '@/hooks/useStaleWhileLoading';
import { Leaderboard } from '@/components/leaderboard/Leaderboard';
import { GoldSkeleton } from '@/components/gold/GoldSkeleton';
import { RefreshingDot } from '@/components/common/RefreshingDot';
import { StartOrJoinPage } from '@/components/home/StartOrJoinCard';

export function LeaderboardPage() {
  const { homegame } = useAuthContext();
  const { players, loading: playersLoading } = usePlayers(homegame?.id);
  const { sessions, loading: sessionsLoading } = useSessions(homegame?.id);

  // One guard per input: after a homegame switch each list stays hidden until
  // its own hook has delivered the new homegame's rows, so players from one
  // game are never ranked against sessions from another.
  const id = homegame?.id;
  const p = useStaleWhileLoading(id ? `standings-players:${id}` : null, players, playersLoading);
  const s = useStaleWhileLoading(id ? `standings-sessions:${id}` : null, sessions, sessionsLoading);
  const isFirstLoad = p.isFirstLoad || s.isFirstLoad;
  const isRefreshing = p.isRefreshing || s.isRefreshing;

  // Deep links reach these tabs before a homegame exists; offer one instead.
  if (!homegame) return <StartOrJoinPage />;
  if (isFirstLoad) return <GoldSkeleton title="Standings" height="h-72" />;

  return (
    <Leaderboard
      sessions={s.data}
      players={p.data}
      currency={homegame?.currency || '$'}
      titleAside={<RefreshingDot show={isRefreshing} />}
    />
  );
}
