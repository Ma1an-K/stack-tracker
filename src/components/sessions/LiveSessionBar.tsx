import { Link, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLiveSession } from '@/contexts/LiveSessionContext';
import { useAuthContext } from '@/contexts/AuthContext';
import { formatHeadline } from '@/lib/gold/money';
import { LivePulse } from './LivePulse';

/** Resume strip pinned to the top of every page while a game is running. */
export function LiveSessionBar() {
  const { liveSession, totalBuyIn } = useLiveSession();
  const { homegame } = useAuthContext();
  const { pathname } = useLocation();

  // Home opens on the live game itself, so the strip would say it twice.
  if (!liveSession || ['/live-session', '/'].includes(pathname)) return null;

  return (
    <Link
      to="/live-session"
      className="live-bar pressable sticky top-2 z-20 mx-auto mb-4 flex min-h-[48px] max-w-3xl items-center gap-3 rounded-full bg-accent px-5 py-2.5"
    >
      <LivePulse />
      <span className="min-w-0 flex-1 truncate text-[0.8125rem]">
        <span className="font-semibold text-gold">Game in progress</span>
        <span className="text-muted-foreground">
          <span className="hidden sm:inline">, {liveSession.players.length} players</span>, <span className="tabular-nums">{formatHeadline(totalBuyIn, homegame?.currency)}</span> in
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1 text-[0.8125rem] font-semibold text-gold">
        Resume
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </span>
    </Link>
  );
}
