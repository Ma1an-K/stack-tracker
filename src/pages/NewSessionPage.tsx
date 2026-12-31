import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import { useLiveSession } from '@/contexts/LiveSessionContext';
import { usePlayers } from '@/hooks/usePlayers';
import { countSessionsIn, useSessions } from '@/hooks/useSessions';
import { useInstallNudge } from '@/contexts/InstallNudgeContext';
import { SessionPaymentInput } from '@/types/database';
import { SessionForm } from '@/components/sessions/SessionForm';
import { Button } from '@/components/ui/button';
import { GoldHeader } from '@/components/gold/GoldHeader';
import { GoldPage } from '@/components/gold/GoldPage';
import { GoldSkeleton } from '@/components/gold/GoldSkeleton';
import { clearStale } from '@/hooks/useStaleWhileLoading';

export function NewSessionPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { homegame, homegames, isOwner } = useAuthContext();
  const { firstSuccess } = useInstallNudge();
  const { liveSession, finish } = useLiveSession();
  const { activePlayers, loading: playersLoading, addPlayer } = usePlayers(homegame?.id);
  const { sessions, loading: sessionsLoading, createSession } = useSessions(homegame?.id, homegame?.name);
  const currency = homegame?.currency || '$';

  // Arriving from "End Session & Cash Out": pre-seed the normal form with the
  // live buy-ins and close the draft once the real session is logged.
  const fromLive = searchParams.get('from') === 'live' && !!liveSession;
  // Arriving from host setup: seat the whole crew so only totals are left.
  const seatAll = !fromLive && searchParams.get('seat') === 'all';

  const addPlayerFresh = async (name: string) => {
    const result = await addPlayer(name);
    if (!result.error) clearStale();
    return result;
  };

  // The account's first session anywhere: none in this homegame (checked before saving)
  // and none in the user's other homegames. A failed count errs towards "not first".
  const isAccountsFirstSession = async () => {
    const others = homegames.filter((h) => h.id !== homegame?.id).map((h) => h.id);
    if (others.length === 0) return true;
    return (await countSessionsIn(others)) === 0;
  };

  const handleSubmit = async (
    date: string,
    players: { player_id: string; buy_in: number; cash_out: number }[],
    notes: string | undefined,
    payments: SessionPaymentInput[]
  ) => {
    // Read before saving: an empty homegame means this may be the account's first session.
    const homegameWasEmpty = !sessionsLoading && sessions.length === 0;
    const result = await createSession(date, players, notes, payments);
    if (!result.error) {
      clearStale();
      if (fromLive) await finish();
      // Land on the result, played back once. Without an id, the newest card in Sessions.
      const newId = (result as { session?: { id?: string } }).session?.id;
      if (newId) navigate(`/recap/${newId}`, { state: { fresh: true } });
      else navigate('/sessions', { state: { expandLatest: true } });
      if (homegameWasEmpty) void isAccountsFirstSession().then((first) => firstSuccess('session', first));
    }
    return result;
  };

  // Players load before the form renders, so chips don't pop in.
  if (playersLoading && activePlayers.length === 0) return <GoldSkeleton title={fromLive ? 'Cash out' : 'New session'} height="h-56" />;

  if (activePlayers.length < 2) {
    return (
      <GoldPage>
        <GoldHeader
          scene="session-form-empty"
          title="Seat at least two players"
          subtitle={
            isOwner
              ? 'A session needs two or more active players in this homegame.'
              : 'A session needs two or more active players. Ask the homegame owner to add them.'
          }
        >
          {isOwner && (
            <Button asChild variant="ink" className="mt-5 h-[3.375rem] w-full text-base">
              <Link to="/players">Add players</Link>
            </Button>
          )}
        </GoldHeader>
      </GoldPage>
    );
  }

  // The strip for the running game is already at the top, so the choice is only offered without one.
  const typeTabs = !fromLive && !liveSession && (
    <div role="tablist" aria-label="Session type" className="-mx-2 mt-3 grid grid-cols-2">
      <Link
        to="/live-session"
        role="tab"
        aria-selected="false"
        className="pressable flex h-11 items-center justify-center rounded-full text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Playing now
      </Link>
      <span
        role="tab"
        aria-selected="true"
        className="flex h-11 items-center justify-center rounded-full bg-[hsl(var(--ink))] text-sm font-semibold text-[hsl(var(--on-ink))]"
      >
        Game finished
      </span>
    </div>
  );

  return (
    <GoldPage>
      <SessionForm
        key={fromLive ? liveSession?.id : seatAll ? 'seat-all' : 'blank'}
        players={activePlayers}
        currency={currency}
        top={{
          title: fromLive ? 'Cash out' : 'New session',
          subtitle: fromLive ? 'Buy-ins, early cash-outs and payments are carried over.' : undefined,
          extra: typeTabs,
        }}
        onSubmit={handleSubmit}
        onAddPlayer={isOwner ? addPlayerFresh : undefined}
        initialPlayers={
          fromLive
            ? liveSession?.players
            : seatAll
              ? activePlayers.map(p => ({ player_id: p.id, buy_in: null }))
              : undefined
        }
        initialPayments={fromLive ? liveSession?.payments ?? [] : undefined}
        initialNotes={fromLive ? liveSession?.notes ?? undefined : undefined}
      />
    </GoldPage>
  );
}
