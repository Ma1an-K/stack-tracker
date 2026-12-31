import { PlayerChip } from '@/components/players/PlayerChip';
import { useMemo } from 'react';
import { SessionWithPlayers, Player } from '@/types/database';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { H2HChart } from './H2HChart';
import { formatCurrency, formatProfit } from '@/lib/settlement/format';
import { parseISO, format } from 'date-fns';

interface HeadToHeadProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  myPlayer: Player | null;
  opponent: Player;
  sessions: SessionWithPlayers[];
  currency: string;
}

interface H2HStats {
  sharedSessions: number;
  myTotalProfit: number;
  opponentTotalProfit: number;
  myWins: number;
  opponentWins: number;
  ties: number;
  myAvgProfit: number;
  opponentAvgProfit: number;
  myBiggestWin: number;
  opponentBiggestWin: number;
  recentResults: {
    date: string;
    myProfit: number;
    opponentProfit: number;
  }[];
}

function calculateH2H(
  sessions: SessionWithPlayers[],
  myPlayerId: string,
  opponentId: string
): H2HStats {
  const shared = sessions.filter(s => {
    const playerIds = s.session_players.map(sp => sp.player_id);
    return playerIds.includes(myPlayerId) && playerIds.includes(opponentId);
  });

  let myTotalProfit = 0;
  let opponentTotalProfit = 0;
  let myWins = 0;
  let opponentWins = 0;
  let ties = 0;
  let myBiggestWin = 0;
  let opponentBiggestWin = 0;

  const recentResults: H2HStats['recentResults'] = [];

  shared
    .sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime())
    .forEach(session => {
      const mySp = session.session_players.find(sp => sp.player_id === myPlayerId)!;
      const oppSp = session.session_players.find(sp => sp.player_id === opponentId)!;

      const myProfit = Number(mySp.cash_out) - Number(mySp.buy_in);
      const oppProfit = Number(oppSp.cash_out) - Number(oppSp.buy_in);

      myTotalProfit += myProfit;
      opponentTotalProfit += oppProfit;

      if (myProfit > oppProfit) myWins++;
      else if (oppProfit > myProfit) opponentWins++;
      else ties++;

      if (myProfit > myBiggestWin) myBiggestWin = myProfit;
      if (oppProfit > opponentBiggestWin) opponentBiggestWin = oppProfit;

      recentResults.push({
        date: session.date,
        myProfit,
        opponentProfit: oppProfit,
      });
    });

  const count = shared.length;

  return {
    sharedSessions: count,
    myTotalProfit,
    opponentTotalProfit,
    myWins,
    opponentWins,
    ties,
    myAvgProfit: count > 0 ? myTotalProfit / count : 0,
    opponentAvgProfit: count > 0 ? opponentTotalProfit / count : 0,
    myBiggestWin,
    opponentBiggestWin,
    recentResults,
  };
}

export function HeadToHead({ open, onOpenChange, myPlayer, opponent, sessions, currency }: HeadToHeadProps) {
  const stats = useMemo(() => {
    if (!myPlayer) return null;
    return calculateH2H(sessions, myPlayer.id, opponent.id);
  }, [sessions, myPlayer, opponent]);

  if (!myPlayer || !stats) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Head to head</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            Claim a player to see head-to-head stats
          </p>
        </DialogContent>
      </Dialog>
    );
  }

  if (myPlayer.id === opponent.id) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Head to head</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            That's you! Select another player to compare.
          </p>
        </DialogContent>
      </Dialog>
    );
  }

  const totalGames = stats.myWins + stats.opponentWins + stats.ties;
  const myWinPct = totalGames > 0 ? Math.round((stats.myWins / totalGames) * 100) : 0;
  const oppWinPct = totalGames > 0 ? Math.round((stats.opponentWins / totalGames) * 100) : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Head to head</DialogTitle>
        </DialogHeader>

        {stats.sharedSessions === 0 ? (
          <p className="text-muted-foreground">
            You and {opponent.name} haven't played together yet
          </p>
        ) : (
          <div className="space-y-6">
            {/* Names header */}
            <div className="grid grid-cols-3 items-center text-center text-sm">
              <div className="flex min-w-0 flex-col items-center gap-2 font-semibold">
                <PlayerChip id={myPlayer.id} name={myPlayer.name} size={72} />
                <span className="max-w-full truncate">{myPlayer.name}</span>
              </div>
              <div className="font-display text-xl text-muted-foreground">vs</div>
              <div className="flex min-w-0 flex-col items-center gap-2 font-semibold">
                <PlayerChip id={opponent.id} name={opponent.name} size={72} />
                <span className="max-w-full truncate">{opponent.name}</span>
              </div>
            </div>

            {/* Win record bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">{stats.myWins} won</span>
                <span>{stats.sharedSessions} sessions together</span>
                <span className="font-semibold text-foreground">{stats.opponentWins} won</span>
              </div>
              <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
                {myWinPct > 0 && (
                  <div
                    className="bg-gold"
                    style={{ width: `${myWinPct}%` }}
                  />
                )}
                {stats.ties > 0 && (
                  <div
                    className="bg-muted-foreground/30"
                    style={{ width: `${100 - myWinPct - oppWinPct}%` }}
                  />
                )}
                {oppWinPct > 0 && (
                  <div
                    className="bg-foreground"
                    style={{ width: `${oppWinPct}%` }}
                  />
                )}
              </div>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-3 gap-y-3 text-center text-sm">
              <StatCell value={formatProfit(stats.myTotalProfit, currency)} positive={stats.myTotalProfit >= 0} />
              <div className="text-sm text-muted-foreground self-center">Total</div>
              <StatCell value={formatProfit(stats.opponentTotalProfit, currency)} positive={stats.opponentTotalProfit >= 0} />

              <StatCell value={formatProfit(stats.myAvgProfit, currency)} positive={stats.myAvgProfit >= 0} />
              <div className="text-sm text-muted-foreground self-center">Per session</div>
              <StatCell value={formatProfit(stats.opponentAvgProfit, currency)} positive={stats.opponentAvgProfit >= 0} />

              <StatCell value={formatCurrency(stats.myBiggestWin, currency)} positive />
              <div className="text-sm text-muted-foreground self-center">Best night</div>
              <StatCell value={formatCurrency(stats.opponentBiggestWin, currency)} positive />
            </div>

            {/* Cumulative P&L chart */}
            <H2HChart
              results={stats.recentResults}
              myName={myPlayer.name}
              opponentName={opponent.name}
              currency={currency}
            />

            {/* Recent results */}
            {stats.recentResults.length > 0 && (
              <section>
                  <h3 className="section-header mb-3">Recent sessions</h3>
                  <div className="space-y-2">
                    {stats.recentResults.slice(0, 10).map((r, i) => (
                      <div key={i} className="grid grid-cols-3 text-sm font-medium tabular-nums">
                        <span className={r.myProfit >= 0 ? 'profit' : 'loss'}>
                          {formatProfit(r.myProfit, currency)}
                        </span>
                        <span className="text-center text-muted-foreground">
                          {format(parseISO(r.date), 'MMM d')}
                        </span>
                        <span className={`text-right ${r.opponentProfit >= 0 ? 'profit' : 'loss'}`}>
                          {formatProfit(r.opponentProfit, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
              </section>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function StatCell({ value, positive }: { value: string; positive: boolean }) {
  return (
    <div className={`font-semibold tabular-nums ${positive ? 'profit' : 'loss'}`}>
      {value}
    </div>
  );
}
