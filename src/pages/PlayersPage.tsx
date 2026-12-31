import { useAuthContext } from '@/contexts/AuthContext';
import { usePlayers } from '@/hooks/usePlayers';
import { usePlayerClaims } from '@/hooks/usePlayerClaims';
import { clearStale, useStaleWhileLoading } from '@/hooks/useStaleWhileLoading';
import { PlayerList } from '@/components/players/PlayerList';
import { ClaimRequestsCard } from '@/components/players/ClaimRequestsCard';
import { GoldHeader } from '@/components/gold/GoldHeader';
import { GoldPage } from '@/components/gold/GoldPage';
import { RefreshingDot } from '@/components/common/RefreshingDot';
import { StartOrJoinPage } from '@/components/home/StartOrJoinCard';

export function PlayersPage() {
  const { homegame, isOwner, user } = useAuthContext();
  const { players: freshPlayers, loading, addPlayer, updatePlayer, deletePlayer, refetch: refetchPlayers } = usePlayers(homegame?.id);
  const { data: players, isFirstLoad, isRefreshing } = useStaleWhileLoading(
    homegame?.id ? `players:${homegame.id}` : null,
    freshPlayers,
    loading
  );
  const {
    pendingRequests,
    loading: claimsLoading,
    requestClaim,
    approveClaim,
    rejectClaim,
    hasRequestedPlayer,
  } = usePlayerClaims(homegame?.id);

  // Deep links reach these tabs before a homegame exists; offer one instead.
  if (!homegame) return <StartOrJoinPage />;

  const handleApproveClaim = async (requestId: string, playerId: string, userId: string) => {
    const result = await approveClaim(requestId, playerId, userId);
    if (!result.error) {
      clearStale();
      refetchPlayers();
    }
    return result;
  };

  const handleAddPlayer = async (name: string) => {
    const result = await addPlayer(name);
    if (!result.error) clearStale();
    return result;
  };

  const handleRequestClaim = async (playerId: string) => {
    const result = await requestClaim(playerId);
    if (!result.error) {
      refetchPlayers();
    }
    return result;
  };

  const hasClaimed = players.some((p) => p.user_id === user?.id);

  return (
    <GoldPage ready={!isFirstLoad}>
      <GoldHeader
        scene="players"
        chips={players.filter((p) => p.is_active)}
        title="Players"
        subtitle={
          isFirstLoad
            ? undefined
            : hasClaimed
            ? `${players.filter((p) => p.is_active).length} active, ${players.length} in all`
            : 'Find your name and tap "This is me" so your results show up in My Stats.'
        }
        action={<RefreshingDot show={isRefreshing} />}
      />

      {isOwner && (
        <ClaimRequestsCard
          requests={pendingRequests}
          loading={claimsLoading}
          onApprove={handleApproveClaim}
          onReject={rejectClaim}
        />
      )}

      <PlayerList
        players={players}
        loading={isFirstLoad}
        isOwner={isOwner}
        currentUserId={user?.id}
        onAddPlayer={handleAddPlayer}
        onUpdatePlayer={updatePlayer}
        onDeletePlayer={deletePlayer}
        onRequestClaim={handleRequestClaim}
        hasRequestedPlayer={hasRequestedPlayer}
        onChipSaved={refetchPlayers}
      />
    </GoldPage>
  );
}
