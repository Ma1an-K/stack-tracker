import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import { usePlayers } from '@/hooks/usePlayers';
import { useSessions } from '@/hooks/useSessions';
import { useStaleWhileLoading } from '@/hooks/useStaleWhileLoading';
import { SessionCard } from '@/components/sessions/SessionCard';
import { SessionForm } from '@/components/sessions/SessionForm';
import { PotSkyline } from '@/components/sessions/PotSkyline';
import { useLiveSession } from '@/contexts/LiveSessionContext';
import { SessionWithPlayers } from '@/types/database';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { GoldHeader } from '@/components/gold/GoldHeader';
import { GoldPage } from '@/components/gold/GoldPage';
import { GoldSkeleton } from '@/components/gold/GoldSkeleton';
import { at } from '@/lib/gold/at';
import { formatHeadline } from '@/lib/gold/money';
import { RefreshingDot } from '@/components/common/RefreshingDot';
import { StartOrJoinPage } from '@/components/home/StartOrJoinCard';

/** Too few nights make a poor skyline. */
const FOR_A_SKYLINE = 3;

export function SessionsPage() {
  const { homegame, isOwner } = useAuthContext();
  const location = useLocation();
  const { players } = usePlayers(homegame?.id);
  const { sessions: liveSessions, loading, updateSession, deleteSession, markSettled } = useSessions(homegame?.id);
  const { data: sessions, isFirstLoad, isRefreshing } = useStaleWhileLoading(
    homegame?.id ? `sessions:${homegame.id}` : null,
    liveSessions,
    loading
  );
  const [editingSession, setEditingSession] = useState<SessionWithPlayers | null>(null);
  const { liveSession } = useLiveSession();

  // Arriving straight after logging a session: open the newest one so the
  // settlement is on screen without another tap.
  const navState = location.state as { expandLatest?: boolean; expandSessionId?: string } | null;
  const expandLatest = !!navState?.expandLatest;
  const expandId = navState?.expandSessionId;

  // Deep links reach these tabs before a homegame exists; offer one instead.
  if (!homegame) return <StartOrJoinPage />;
  if (isFirstLoad) return <GoldSkeleton title="Sessions" height="h-52" />;

  const currency = homegame.currency || '$';
  const played = sessions.reduce((sum, x) => sum + x.session_players.reduce((t, sp) => t + Number(sp.buy_in), 0), 0);

  return (
    <GoldPage>
      {sessions.length === 0 ? (
        <GoldHeader scene="sessions-none" title="No sessions yet" subtitle="Start a live game to track buy-ins as you play, or log one that's already finished.">
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <Button asChild variant="ink" className="h-[3.375rem] px-3 text-base">
              <Link to="/live-session">{liveSession ? 'Back to the table' : 'Start live game'}</Link>
            </Button>
            <Button asChild variant="inkQuiet" className="h-[3.375rem] px-3 text-base">
              <Link to="/new-session">Log a result</Link>
            </Button>
          </div>
        </GoldHeader>
      ) : (
        <>
          {sessions.length >= FOR_A_SKYLINE ? (
            <>
              <header className="on-gold">
                <div className="gold-in flex min-h-[2.75rem] items-center justify-between gap-3">
                  <h1 className="page-title">Sessions</h1>
                  <RefreshingDot show={isRefreshing} />
                </div>
                <p className="gold-in mt-1" style={at(1)}>{sessions.length} nights, {formatHeadline(Math.round(played), currency)} put in</p>
              </header>
              <PotSkyline sessions={sessions} currency={currency} />
            </>
          ) : (
            <GoldHeader
              scene="sessions-few"
              title="Sessions"
              subtitle={`${sessions.length} ${sessions.length === 1 ? 'night' : 'nights'}, ${formatHeadline(Math.round(played), currency)} put in`}
              action={<RefreshingDot show={isRefreshing} />}
            />
          )}
          <div className="pt-3">
            {sessions.map((session, i) => (
              <div key={session.id} className="row-in" style={at(Math.min(i, 9))}>
                <SessionCard
                  session={session}
                  currency={currency}
                  homegameName={homegame.name}
                  defaultExpanded={expandLatest && (expandId ? session.id === expandId : i === 0)}
                  // Only owners and admins may change a logged session (RLS on `sessions`).
                  onEdit={isOwner ? () => setEditingSession(session) : undefined}
                  onDelete={isOwner ? () => deleteSession(session.id) : undefined}
                  onMarkSettled={isOwner ? (settled) => markSettled(session.id, settled) : undefined}
                  actionsDisabled={isRefreshing}
                />
              </div>
            ))}
          </div>
        </>
      )}

      <Dialog open={!!editingSession} onOpenChange={() => setEditingSession(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit session</DialogTitle>
          </DialogHeader>
          {editingSession && (
            <SessionForm
              players={players}
              currency={currency}
              existingSession={editingSession}
              onSubmit={(date, playerData, notes, payments) =>
                updateSession(editingSession.id, date, playerData, notes, payments)
              }
              onCancel={() => setEditingSession(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </GoldPage>
  );
}
