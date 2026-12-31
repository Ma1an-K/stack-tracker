import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import { useLiveSession } from '@/contexts/LiveSessionContext';
import { usePlayers } from '@/hooks/usePlayers';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Trash2 } from 'lucide-react';
import { GoldHeader } from '@/components/gold/GoldHeader';
import { GoldPage } from '@/components/gold/GoldPage';
import { GoldSkeleton } from '@/components/gold/GoldSkeleton';
import { SetupView } from '@/components/live/SetupView';
import { TrackerView } from '@/components/live/TrackerView';
import { useHomegameLiveController } from '@/components/live/useHomegameLiveController';

/* ------------------------------------------------------------------ */

function DiscardButton() {
  const navigate = useNavigate();
  const { finish } = useLiveSession();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="inkQuiet" size="sm">
          <Trash2 />
          Discard
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Discard live session?</AlertDialogTitle>
          <AlertDialogDescription>
            All buy-ins tracked so far will be thrown away. Nothing is logged to your history.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep playing</AlertDialogCancel>
          <AlertDialogAction
            onClick={async () => {
              const { error } = await finish();
              if (!error) navigate('/');
            }}
            className="bg-destructive bg-none text-destructive-foreground shadow-none hover:bg-destructive/90"
          >
            Discard
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function LiveSessionPage() {
  const [searchParams] = useSearchParams();
  const { homegame } = useAuthContext();
  const { liveSession, loading, start } = useLiveSession();
  const playersApi = usePlayers(homegame?.id);
  const { players, activePlayers, loading: playersLoading } = playersApi;
  const controller = useHomegameLiveController(playersApi);

  if ((loading && !liveSession) || (playersLoading && players.length === 0)) return <GoldSkeleton title={liveSession ? 'Live game' : 'Start a live game'} height="h-56" />;

  if (controller) return <TrackerView controller={controller} title="Live game" backTo="/" action={<DiscardButton />} />;

  if (activePlayers.length < 2) {
    return (
      <GoldPage>
        <GoldHeader scene="setup-empty" title="Seat at least two players" subtitle="A live game needs two or more active players in this homegame." backTo="/">
          <Button asChild variant="ink" className="mt-5 h-[3.375rem] w-full text-base">
            <Link to="/players">Go to Players</Link>
          </Button>
        </GoldHeader>
      </GoldPage>
    );
  }

  return (
    <SetupView
      players={activePlayers}
      onStart={start}
      currency={homegame?.currency}
      initialSelected={searchParams.get('seat') === 'all' ? activePlayers.map(p => p.id) : undefined}
    />
  );
}
