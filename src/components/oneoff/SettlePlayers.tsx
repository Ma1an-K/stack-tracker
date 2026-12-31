import { useState } from 'react';
import { Trash2, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatCurrency, formatProfit } from '@/lib/settlement/format';
import { cn } from '@/lib/utils';
import type { GameSummary } from '@/lib/settlement/settle';
import type { OneOffGame } from '@/lib/oneOff/types';
import type { OneOffAction } from '@/lib/oneOff/reducer';
import { PlayerChip } from '@/components/players/PlayerChip';
import { MoneyField } from './MoneyField';
import { NameField } from './NameField';

interface SettlePlayersProps {
  game: OneOffGame;
  /** The game's totals and Profits from its Settlement, or null when it has none. */
  summary: GameSummary | null;
  run: (action: OneOffAction) => { error: string | null };
  /** Locks every control, e.g. while the game is being saved. */
  disabled?: boolean;
}

/** Every player's buy-in and cash-out on the settle screen, with add, rename and remove. */
export function SettlePlayers({ game, summary, run, disabled = false }: SettlePlayersProps) {
  const [newName, setNewName] = useState('');
  const { currency } = game;
  const totalBuyIn = summary?.totalBuyIn ?? 0;
  const totalCashOut = summary?.totalCashOut ?? 0;

  const addPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled || !newName.trim()) return;
    const { error } = run({ type: 'addPlayer', id: crypto.randomUUID(), name: newName, buyIn: 0 });
    if (!error) setNewName('');
  };

  return (
    <section className="space-y-5">
      {/* Below sm the name takes its own line above the amounts, so it is never squeezed. */}
      <div className="grid grid-cols-[1fr_1fr_2.75rem] sm:grid-cols-[1fr_6.5rem_6.5rem_2.75rem] items-end gap-x-1.5 gap-y-2 text-sm text-muted-foreground">
        <h2 className="section-header col-span-3 sm:col-span-1">Players</h2>
        <span className="text-right">Buy-in</span>
        <span className="text-right">Cash-out</span>
        <span className="sr-only">Remove</span>
      </div>

      {game.players.map(p => {
        const profit = p.cash_out === null ? null : summary?.profits.get(p.id) ?? null;
        return (
          <div key={p.id}>
            <div className="grid grid-cols-[1fr_1fr_2.75rem] sm:grid-cols-[1fr_6.5rem_6.5rem_2.75rem] items-center gap-1.5">
              <div className="col-span-3 flex min-w-0 items-center gap-3 sm:col-span-1">
                <PlayerChip id={p.id} name={p.name} size={36} />
                <NameField
                  className="min-w-0 flex-1"
                  value={p.name}
                  label={`Name for ${p.name}`}
                  disabled={disabled}
                  onCommit={name => run({ type: 'renamePlayer', id: p.id, name })}
                />
                {profit !== null && Math.abs(profit) > 0.005 && (
                  <p className={cn('shrink-0 pr-3 font-semibold tabular-nums sm:pr-0', profit > 0 ? 'profit' : 'loss')}>
                    {formatProfit(profit, currency)}
                  </p>
                )}
              </div>
              <MoneyField
                value={p.buy_in}
                currency={currency}
                label={`Buy-in for ${p.name}`}
                disabled={disabled}
                onCommit={v => run({ type: 'setBuyIn', id: p.id, total: v ?? 0 })}
              />
              <MoneyField
                value={p.cash_out}
                currency={currency}
                label={`Cash-out for ${p.name}`}
                disabled={disabled}
                allowEmpty
                onCommit={v =>
                  run(v === null ? { type: 'rejoin', id: p.id } : { type: 'setCashOut', id: p.id, amount: v })
                }
              />
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive"
                disabled={disabled}
                onClick={() => run({ type: 'removePlayer', id: p.id })}
                aria-label={`Remove ${p.name}`}
              >
                <Trash2 />
              </Button>
            </div>
          </div>
        );
      })}

      <form onSubmit={addPlayer} className="flex gap-2">
        <Input
          aria-label="New player"
          placeholder="New player"
          value={newName}
          maxLength={60}
          disabled={disabled}
          onChange={e => setNewName(e.target.value)}
          className="h-11"
        />
        <Button type="submit" variant="secondary" className="h-11 shrink-0" disabled={disabled || !newName.trim()}>
          <UserPlus />
          Add player
        </Button>
      </form>

      <dl className="grid grid-cols-2 gap-2">
        <div>
          <dt className="text-sm text-muted-foreground">Total buy-ins</dt>
          <dd className="font-semibold tabular-nums">{formatCurrency(totalBuyIn, currency)}</dd>
        </div>
        <div className="text-right">
          <dt className="text-sm text-muted-foreground">Total cash-outs</dt>
          <dd className="font-semibold tabular-nums">{formatCurrency(totalCashOut, currency)}</dd>
        </div>
      </dl>
    </section>
  );
}
