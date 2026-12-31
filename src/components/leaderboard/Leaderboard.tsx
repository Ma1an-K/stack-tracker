import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { SessionWithPlayers, Player } from '@/types/database';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowDown, ArrowUp, Trophy } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { GoldLedge } from '@/components/gold/GoldLedge';
import { cn } from '@/lib/utils';
import { TimeFrame, filterSessionsByTimeFrame, calculateLeaderboard } from '@/lib/leaderboard';
import { formatHeadline } from '@/lib/gold/money';
import { formatProfit } from '@/lib/settlement/format';
import { computeHomegameBadges } from '@/lib/badges';
import { ordinal, rankShift } from '@/lib/recap/recap';
import { useFlip } from '@/hooks/useFlip';
import { useOpening } from '@/hooks/useOpening';
import { PlayerBadges } from '@/components/badges/PlayerBadges';
import { PlayerChip } from '@/components/players/PlayerChip';
import { HeadToHead } from './HeadToHead';
import { Podium } from './Podium';
import { useAuthContext } from '@/contexts/AuthContext';

const FRAMES: { value: TimeFrame; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
  { value: 'all', label: 'All time' },
];

interface LeaderboardProps {
  sessions: SessionWithPlayers[];
  players: Player[];
  currency: string;
  /** Optional slot rendered next to the title (e.g. a refreshing indicator). */
  titleAside?: React.ReactNode;
}

export function Leaderboard({ sessions, players, currency, titleAside }: LeaderboardProps) {
  const [timeFrame, setTimeFrame] = useState<TimeFrame>('all');
  const [h2hOpponent, setH2hOpponent] = useState<Player | null>(null);
  const { user, homegame } = useAuthContext();
  const board = useRef<HTMLDivElement>(null);
  useFlip(board, timeFrame);

  const filteredSessions = filterSessionsByTimeFrame(sessions, timeFrame);
  const leaderboard = calculateLeaderboard(filteredSessions, players);

  // Find the current user's claimed player in this homegame
  const myPlayer = useMemo(
    () => players.find(p => p.user_id === user?.id) || null,
    [players, user]
  );

  // Compute badges from ALL sessions (not filtered) since badges are cumulative
  const badgeMap = useMemo(
    () => computeHomegameBadges(sessions, players, homegame?.disabled_badges ?? []),
    [sessions, players, homegame?.disabled_badges]
  );

  // Places gained or lost in this time frame since the night before the last one.
  const latest = filteredSessions.reduce<SessionWithPlayers | null>((a, s) => (!a || s.date > a.date ? s : a), null);
  const shifts = new Map(
    latest && filteredSessions.length > 1
      ? rankShift(filteredSessions.filter(s => s.id !== latest.id), filteredSessions, players)
          .map(m => [m.player.id, m.from === null ? 0 : m.from - m.to])
      : []
  );
  const shiftFor = (id: string) => {
    const by = shifts.get(id) ?? 0;
    if (by === 0) return null;
    const Icon = by > 0 ? ArrowUp : ArrowDown;
    return (
      <span className={cn('inline-flex shrink-0 items-center text-xs font-semibold tabular-nums', by > 0 ? 'profit' : 'loss')}>
        <Icon className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden="true" />
        {Math.abs(by)}
        <span className="sr-only">{by > 0 ? ' up since last session' : ' down since last session'}</span>
      </span>
    );
  };
  const badgesFor = (id: string, max: number) => {
    const badges = badgeMap.get(id) ?? [];
    return badges.length > 0 ? <PlayerBadges badges={badges} currency={currency} size="sm" maxDisplay={max} /> : null;
  };

  // Three on the podium needs a fourth to stand on something; two just get the list.
  const podium = leaderboard.length >= 3 ? leaderboard.slice(0, 3) : [];
  const rest = leaderboard.slice(podium.length);
  // The page opens once. Changing time frame moves the steps and the chips instead.
  const [opening, endOpening] = useOpening(leaderboard.length > 0, 1800);

  const myIndex = leaderboard.findIndex(s => s.player.id === myPlayer?.id);
  const me = leaderboard[myIndex];
  const ahead = leaderboard[myIndex - 1];
  const behind = leaderboard[myIndex + 1];
  const story = !me
    ? null
    : ahead
      ? `You're ${ordinal(myIndex + 1)}, ${formatHeadline(ahead.netProfit - me.netProfit, currency)} behind ${ahead.player.name}`
      : behind
        ? `You're in front, ${formatHeadline(me.netProfit - behind.netProfit, currency)} clear of ${behind.player.name}`
        : null;

  return (
    <div className="px-1.5 md:px-0" data-open={opening}>
      <header className="on-gold">
        <div className="gold-in flex items-end justify-between gap-3">
          <h1 className="page-title">Standings</h1>
          {titleAside}
        </div>
        <p className="gold-in mt-1 min-h-[1.5rem]" style={{ '--i': 1 } as CSSProperties}>{story}</p>
        <Tabs value={timeFrame} onValueChange={(v) => { endOpening(); setTimeFrame(v as TimeFrame); }}>
          <TabsList className="gold-in relative -mx-2 mt-3 grid h-11 grid-cols-4 border-0 bg-transparent p-0" style={{ '--i': 2 } as CSSProperties} aria-label="Time frame">
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1/4 rounded-full bg-[hsl(var(--ink))] transition-transform duration-500 [transition-timing-function:cubic-bezier(0.3,1.35,0.5,1)]"
              style={{ transform: `translateX(${FRAMES.findIndex((f) => f.value === timeFrame) * 100}%)` }}
            />
            {FRAMES.map(({ value, label }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="relative rounded-full px-1 font-semibold text-foreground data-[state=active]:bg-transparent data-[state=active]:text-[hsl(var(--on-ink))] data-[state=active]:shadow-none"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </header>
      {podium.length === 0 && <GoldLedge scene="standings-list" className="h-7" />}

      {leaderboard.length === 0 ? (
        <EmptyState
          className="mt-6"
          title="No results here yet"
          description={timeFrame === 'all' ? 'Standings appear once the first session is logged.' : 'No sessions in this period. Try a longer time frame.'}
        />
      ) : (
        <div ref={board}>
          {podium.length > 0 && (
            <Podium
              top={podium}
              frame={timeFrame}
              currency={currency}
              myPlayerId={myPlayer?.id}
              onOpen={(s) => setH2hOpponent(s.player)}
              badgesFor={(id) => badgesFor(id, 2)}
              shiftFor={shiftFor}
            />
          )}
          {rest.length > 0 && (
            <ol
              start={podium.length + 1}
              className="pt-1"
              aria-label="Leaderboard. Choose a player for head-to-head."
            >
              {rest.map((stat, i) => {
                const rank = podium.length + i + 1;
                const isMe = myPlayer?.id === stat.player.id;
                return (
                  <li
                    key={stat.player.id}
                    data-flip={stat.player.id}
                    style={{ '--i': Math.min(i, 7) } as CSSProperties}
                    className={cn('row-in relative -mx-2 flex min-h-[64px] items-center gap-3 rounded-xl px-2 py-1.5', isMe && 'bg-secondary')}
                  >
                    {/* The whole row is one button; the badge chips sit above it so
                        they stay separately tappable (no nested interactive elements). */}
                    <button
                      type="button"
                      onClick={() => setH2hOpponent(stat.player)}
                      aria-label={`${stat.player.name}, rank ${rank}, ${formatProfit(stat.netProfit, currency)}. Open head-to-head`}
                      className="absolute inset-0 rounded-xl transition-colors hover:bg-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    />
                    <span aria-hidden="true" className="pointer-events-none w-4 shrink-0 font-medium tabular-nums text-muted-foreground">{rank}</span>
                    <PlayerChip id={stat.player.id} name={stat.player.name} size={40} className="pointer-events-none relative" />
                    <span className="pointer-events-none relative min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span aria-hidden="true" className="truncate font-semibold">{isMe ? 'You' : stat.player.name}</span>
                        {shiftFor(stat.player.id)}
                      </span>
                      <span aria-hidden="true" className="block whitespace-nowrap text-sm text-muted-foreground tabular-nums">
                        {stat.sessionsPlayed} session{stat.sessionsPlayed !== 1 ? 's' : ''}
                        <span className="hidden sm:inline">, averaging {formatProfit(stat.avgProfit, currency)}</span>
                      </span>
                    </span>
                    <span className="relative z-[1] flex shrink-0 items-center">{badgesFor(stat.player.id, 2)}</span>
                    <span aria-hidden="true" className={cn('pointer-events-none relative min-w-[5.25rem] shrink-0 text-right font-semibold tabular-nums', stat.netProfit >= 0 ? 'profit' : 'loss')}>
                      {formatProfit(stat.netProfit, currency)}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
          <p className="pt-5 text-sm text-muted-foreground tabular-nums">
            {leaderboard.length} players have put in {formatHeadline(leaderboard.reduce((sum, s) => sum + s.totalBuyIn, 0), currency)} over {filteredSessions.length} session{filteredSessions.length !== 1 ? 's' : ''}
          </p>
        </div>
      )}

      {h2hOpponent && (
        <HeadToHead
          open={!!h2hOpponent}
          onOpenChange={(open) => !open && setH2hOpponent(null)}
          myPlayer={myPlayer}
          opponent={h2hOpponent}
          sessions={sessions}
          currency={currency}
        />
      )}
    </div>
  );
}
