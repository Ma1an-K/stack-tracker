import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Play, Radio } from 'lucide-react';
import { useAuthContext } from '@/contexts/AuthContext';
import { useOneOffGame } from '@/contexts/OneOffGameContext';
import { useSavedOneOffGames } from '@/hooks/useSavedOneOffGames';
import { greeting } from '@/lib/greeting';
import { at } from '@/lib/gold/at';
import { Button } from '@/components/ui/button';
import { GoldHeader } from '@/components/gold/GoldHeader';
import { GoldPage } from '@/components/gold/GoldPage';
import { StartGameDialog } from '@/components/oneoff/StartGameDialog';
import { SavedGamesList } from '@/components/oneoff/SavedGamesList';
import { playerCount } from '@/lib/oneOff/format';
import { StartOrJoinCard } from './StartOrJoinCard';
import { InstallBanner } from '@/components/install/InstallBanner';

/** Home for a signed-in user who isn't in any homegame yet: quick games first, then start or join one. */
export function NoHomegameHome() {
  const { profile } = useAuthContext();
  const { game } = useOneOffGame();
  const { games, loading } = useSavedOneOffGames();
  const [startMode, setStartMode] = useState<'live' | 'totals' | null>(null);

  return (
    <GoldPage>
      <GoldHeader
        scene="home"
        title={profile?.display_name || profile?.username || 'Welcome'}
        subtitle={greeting()}
        chips={game?.players.map(p => ({ id: p.id, name: p.name }))}
      >
        {game ? (
          <>
            <Button asChild variant="ink" className="mt-5 h-[3.375rem] w-full text-base">
              <Link to={game.mode === 'live' ? '/one-off/live' : '/one-off/settle'}>
                <Play />
                Resume {game.label.trim() || 'one-off game'}
              </Link>
            </Button>
            <p className="mt-3">{`${game.mode === 'live' ? 'Live now' : 'Final totals'}, ${playerCount(game.players.length)}`}</p>
          </>
        ) : (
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
        )}
      </GoldHeader>

      <div className="space-y-9 pt-5">
      <InstallBanner />
      <StartOrJoinCard className="row-in" />

      <section className="row-in space-y-1" style={at(1)} aria-labelledby="saved-games-title">
        <h2 id="saved-games-title" className="section-header">
          Saved games
        </h2>
        <SavedGamesList games={games} loading={loading} />
      </section>

      <StartGameDialog mode={startMode} onOpenChange={o => { if (!o) setStartMode(null); }} />
      </div>
    </GoldPage>
  );
}
