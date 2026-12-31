import { Link, Navigate } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';
import { useOneOffGame } from '@/contexts/OneOffGameContext';
import { Button } from '@/components/ui/button';
import { GoldHeader } from '@/components/gold/GoldHeader';
import { GoldPage } from '@/components/gold/GoldPage';
import { TrackerView } from '@/components/live/TrackerView';
import { useOneOffLiveController } from '@/components/live/useOneOffLiveController';

export function OneOffLivePage() {
  const { game, storageOk } = useOneOffGame();
  const controller = useOneOffLiveController();

  // A final-totals game has no live tracker; it is entered on the settle screen.
  if (game?.mode === 'totals') return <Navigate to="/one-off/settle" replace />;

  const notice = !storageOk && (
    <p className="flex items-start gap-1.5 pt-4 text-sm text-warning">
      <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      This game is only kept until you close or refresh this page.
    </p>
  );

  if (controller) return <TrackerView controller={controller} title={game?.label.trim() || 'One-off game'} backTo="/one-off" notice={notice} />;

  return (
    <GoldPage>
      <GoldHeader scene="oneoff-none" title="No game in progress" subtitle="Start a live one-off game to track buy-ins here." backTo="/one-off">
        <Button asChild variant="ink" className="mt-5 h-[3.375rem] w-full text-base">
          <Link to="/one-off">Go to one-off games</Link>
        </Button>
      </GoldHeader>
      {notice}
    </GoldPage>
  );
}
