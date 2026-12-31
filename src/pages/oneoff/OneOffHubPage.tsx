import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Play, Radio, Trash2, TriangleAlert } from 'lucide-react';
import { useOneOffGame } from '@/contexts/OneOffGameContext';
import { useSavedOneOffGames } from '@/hooks/useSavedOneOffGames';
import { at } from '@/lib/gold/at';
import { BigMoney } from '@/components/gold/BigMoney';
import { GoldHeader } from '@/components/gold/GoldHeader';
import { GoldPage } from '@/components/gold/GoldPage';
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
import { StartGameDialog } from '@/components/oneoff/StartGameDialog';
import { SavedGamesList } from '@/components/oneoff/SavedGamesList';
import { playerCount } from '@/lib/oneOff/format';

function DiscardGameButton() {
  const { discard } = useOneOffGame();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="inkQuiet" className="h-[3.375rem] px-5">
          <Trash2 />
          Discard
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Discard this game?</AlertDialogTitle>
          <AlertDialogDescription>
            Everything tracked so far will be thrown away. Nothing is saved to your history.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep game</AlertDialogCancel>
          <AlertDialogAction
            onClick={discard}
            className="bg-destructive bg-none text-destructive-foreground shadow-none hover:bg-destructive/90"
          >
            Discard
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function OneOffHubPage() {
  const { game, storageOk, totalBuyIn } = useOneOffGame();
  const { games, loading } = useSavedOneOffGames();
  const [startMode, setStartMode] = useState<'live' | 'totals' | null>(null);

  return (
    <GoldPage>
      {game ? (
        <GoldHeader
          scene="oneoff-resume"
          title={game.label.trim() || 'One-off game'}
          subtitle={`${game.mode === 'live' ? 'Live now' : 'Final totals'}, ${playerCount(game.players.length)}`}
          backTo="/"
          chips={game.players.map(p => ({ id: p.id, name: p.name }))}
        >
          {game.mode === 'live' && <p className="big-money-fit mt-4"><BigMoney value={totalBuyIn} currency={game.currency} /></p>}
          <div className="mt-5 flex gap-2.5">
            <Button asChild variant="ink" className="h-[3.375rem] flex-1 text-base">
              <Link to={game.mode === 'live' ? '/one-off/live' : '/one-off/settle'}>
                <Play />
                Resume
              </Link>
            </Button>
            <DiscardGameButton />
          </div>
        </GoldHeader>
      ) : (
        <GoldHeader scene="oneoff" title="One-off games" subtitle="For a night with people who aren't in a homegame." backTo="/">
          <div className="mt-5 grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-2">
            <Button variant="ink" className="h-[3.375rem]" onClick={() => setStartMode('live')}>
              <Radio />
              Start live game
            </Button>
            <Button variant="inkQuiet" className="h-[3.375rem]" onClick={() => setStartMode('totals')}>
              <ClipboardList />
              Enter final totals
            </Button>
          </div>
        </GoldHeader>
      )}

      {game && !storageOk && (
        <p className="flex items-start gap-1.5 pt-4 text-sm text-warning">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          This game is only kept until you close or refresh this page.
        </p>
      )}
      {game && <p className="pt-4 text-sm text-muted-foreground">Finish or discard the game in progress to start another.</p>}

      <section className="row-in space-y-1 pt-6" style={at(1)}>
        <h2 className="section-header">Saved games</h2>
        <SavedGamesList games={games} loading={loading} />
      </section>

      <StartGameDialog mode={startMode} onOpenChange={o => { if (!o) setStartMode(null); }} />
    </GoldPage>
  );
}
