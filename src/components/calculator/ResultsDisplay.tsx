import { Card } from '@/lib/poker/cards';
import { CardDisplay } from './CardDisplay';
import { PlayerData } from './PlayerInput';
import { BoardData } from './BoardInput';
import { determineWinners, evaluateBestHand, GameMode, PlayerResult, HAND_RANK_NAMES } from '@/lib/poker/evaluator';
import { calculateSidepots, Pot } from '@/lib/poker/sidepots';
import { cn } from '@/lib/utils';

interface ResultsDisplayProps {
  players: PlayerData[];
  boards: BoardData[];
  mode: GameMode;
}

interface BoardResult {
  boardIndex: number;
  boardCards: Card[];
  playerResults: PlayerResult[];
}

export function ResultsDisplay({ players, boards, mode }: ResultsDisplayProps) {
  // Filter valid players (with hole cards)
  const validPlayers = players.filter(p => p.holeCards.length >= (mode === 'omaha' ? 4 : 1));
  
  if (validPlayers.length < 2) {
    return (
      <p className="text-muted-foreground">Add at least 2 players with hole cards to see results</p>
    );
  }
  
  // Calculate sidepots
  const pots = calculateSidepots(
    validPlayers.map(p => ({
      playerId: p.id,
      playerName: p.name,
      stackSize: p.stackSize,
      isAllIn: p.isAllIn,
    }))
  );
  
  // Evaluate each board
  const boardResults: BoardResult[] = boards.map((board, index) => {
    const boardCards = [
      ...(board.flop.filter(Boolean) as Card[]),
      board.turn,
      board.river,
    ].filter(Boolean) as Card[];
    
    if (boardCards.length < 3) {
      return {
        boardIndex: index,
        boardCards,
        playerResults: validPlayers.map(p => ({
          playerId: p.id,
          hand: null,
          isWinner: false,
          isTied: false,
        })),
      };
    }
    
    const results = determineWinners(
      validPlayers.map(p => ({ id: p.id, holeCards: p.holeCards })),
      boardCards,
      mode
    );
    
    return {
      boardIndex: index,
      boardCards,
      playerResults: results,
    };
  });
  
  // Calculate final chip movements
  const chipMovements = calculateChipMovements(validPlayers, pots, boardResults, mode);
  
  return (
    <div className="space-y-8">
      {/* Pots Summary */}
      <section>
        <h3 className="section-header mb-1">Pots</h3>
          {pots.map((pot, i) => (
            <div key={i} className="flex items-center justify-between py-2">
              <span>{pot.name}</span>
              <div className="flex items-baseline gap-4">
                <span className="text-sm text-muted-foreground">
                  {pot.eligiblePlayerIds.length} players
                </span>
                <span className="min-w-[3.5rem] text-right font-semibold tabular-nums">{pot.amount}</span>
              </div>
            </div>
          ))}
          <div className="flex items-center justify-between py-2 font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{pots.reduce((sum, p) => sum + p.amount, 0)}</span>
          </div>
      </section>
      
      {/* Results per Board */}
      {boardResults.map((result, boardIdx) => (
        <section key={boardIdx}>
          <h3 className="section-header mb-2">
            {boards.length === 1 ? 'Hands' : `Runout ${boardIdx + 1}`}
          </h3>
            {result.boardCards.length < 3 ? (
              <p className="text-sm text-muted-foreground">
                Need at least a flop (3 cards) to evaluate
              </p>
            ) : (
              <div className="space-y-3">
                {/* Board Cards */}
                <div className="flex gap-1">
                  {result.boardCards.map((card, i) => (
                    <CardDisplay key={`${card}-${i}`} card={card} size="sm" />
                  ))}
                </div>
                
                {/* Player Results */}
                <div className="space-y-2">
                  {result.playerResults.map((pr) => {
                    const player = validPlayers.find(p => p.id === pr.playerId);
                    if (!player) return null;
                    
                    return (
                      <div
                        key={pr.playerId}
                        className="flex items-center justify-between gap-3 py-1.5"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{player.name}</span>
                          <div className="flex gap-0.5">
                            {player.holeCards.map((card, i) => (
                              <CardDisplay key={`${card}-${i}`} card={card} size="sm" />
                            ))}
                          </div>
                        </div>
                        <div className="text-right">
                          {pr.hand ? (
                            <>
                              <div className={cn('font-semibold', pr.isWinner && 'profit')}>
                                {pr.isWinner && (pr.isTied ? 'Splits with ' : 'Wins with ')}
                                {HAND_RANK_NAMES[pr.hand.handRank]}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {pr.hand.description}
                              </div>
                            </>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              Cannot evaluate
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
        </section>
      ))}
      
      {/* Final Chip Movements */}
      {Object.keys(chipMovements).length > 0 && (
        <section>
          <h3 className="section-header mb-1">What everyone ends up with</h3>
              {validPlayers.map(player => {
                const movement = Math.round(chipMovements[player.id] || 0);
                const net = movement - player.stackSize;
                
                return (
                  <div key={player.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="font-semibold">{player.name}</span>
                    <div className="flex items-baseline gap-4 tabular-nums">
                      <span className="text-sm text-muted-foreground">Put in {player.stackSize}, got {movement}</span>
                      <span className={cn('min-w-[3.5rem] text-right font-semibold', net > 0 ? 'profit' : net < 0 ? 'loss' : 'text-muted-foreground')}>
                        {net > 0 ? '+' : ''}{net}
                      </span>
                    </div>
                  </div>
                );
              })}
        </section>
      )}
    </div>
  );
}

function calculateChipMovements(
  players: PlayerData[],
  pots: Pot[],
  boardResults: BoardResult[],
  mode: GameMode
): Record<string, number> {
  const movements: Record<string, number> = {};
  
  // Initialize all players with 0
  for (const player of players) {
    movements[player.id] = 0;
  }
  
  // If no valid board results, return empty
  const validResults = boardResults.filter(r => r.boardCards.length >= 3);
  if (validResults.length === 0) return movements;
  
  // Split each pot among boards
  const numBoards = validResults.length;
  
  for (const boardResult of validResults) {
    for (const pot of pots) {
      const potAmountForBoard = pot.amount / numBoards;
      
      // For each pot, we need to find the winner among ONLY the eligible players
      const eligiblePlayers = players.filter(p => pot.eligiblePlayerIds.includes(p.id));
      
      if (eligiblePlayers.length === 0) continue;
      
      // If only one player is eligible, they get the pot (uncontested)
      if (eligiblePlayers.length === 1) {
        movements[eligiblePlayers[0].id] += potAmountForBoard;
        continue;
      }
      
      // Evaluate hands for eligible players only and find winner(s)
      const eligibleResults = eligiblePlayers.map(player => {
        const hand = evaluateBestHand(player.holeCards, boardResult.boardCards, mode);
        return { playerId: player.id, hand };
      }).filter(r => r.hand !== null);
      
      if (eligibleResults.length === 0) continue;
      
      // Sort by hand strength and find best
      eligibleResults.sort((a, b) => {
        const aVal = a.hand!.rankValue;
        const bVal = b.hand!.rankValue;
        if (aVal !== bVal) return bVal - aVal;
        
        // Compare tiebreakers
        for (let i = 0; i < Math.max(a.hand!.tiebreakers.length, b.hand!.tiebreakers.length); i++) {
          const aT = a.hand!.tiebreakers[i] || 0;
          const bT = b.hand!.tiebreakers[i] || 0;
          if (aT !== bT) return bT - aT;
        }
        return 0;
      });
      
      // Find all players tied with the best hand
      const bestHand = eligibleResults[0].hand!;
      const winners = eligibleResults.filter(r => {
        if (r.hand!.rankValue !== bestHand.rankValue) return false;
        for (let i = 0; i < Math.max(r.hand!.tiebreakers.length, bestHand.tiebreakers.length); i++) {
          const rT = r.hand!.tiebreakers[i] || 0;
          const bT = bestHand.tiebreakers[i] || 0;
          if (rT !== bT) return false;
        }
        return true;
      });
      
      // Split pot among winners
      const amountPerWinner = potAmountForBoard / winners.length;
      for (const winner of winners) {
        movements[winner.playerId] += amountPerWinner;
      }
    }
  }
  
  return movements;
}
