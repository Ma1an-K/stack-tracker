import { useMemo, useState } from 'react';
import { Plus, Trash2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { settleCalculatorRows, type CalculatorRow } from '@/lib/calculator/settle';
import { describeRefusal, summaryOf } from '@/lib/settlement/settle';
import { formatCurrency, formatProfit } from '@/lib/settlement/format';

const CURRENCIES = [
  { code: 'USD', symbol: '$' },
  { code: 'EUR', symbol: '€' },
  { code: 'GBP', symbol: '£' },
  { code: 'AUD', symbol: 'A$' },
  { code: 'CAD', symbol: 'C$' },
  { code: 'NZD', symbol: 'NZ$' },
];

function newPlayer(): CalculatorRow {
  return {
    id: typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : String(Math.random()),
    name: '',
    buyIn: 0,
    cashOut: 0,
  };
}

export function PublicSettlementCalculator() {
  const [players, setPlayers] = useState<CalculatorRow[]>(() => [
    { ...newPlayer(), name: 'Player 1' },
    { ...newPlayer(), name: 'Player 2' },
    { ...newPlayer(), name: 'Player 3' },
  ]);
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [submitted, setSubmitted] = useState(false);

  const symbol = CURRENCIES.find(c => c.code === currencyCode)?.symbol ?? '$';

  const result = useMemo(() => settleCalculatorRows(players), [players]);
  // Unbalanced rows still have their totals and Profits; only invalid rows have none.
  const summary = summaryOf(result);
  const showResults = submitted;

  const updatePlayer = (id: string, patch: Partial<CalculatorRow>) => {
    setPlayers(prev => prev.map(p => (p.id === id ? { ...p, ...patch } : p)));
  };

  const addPlayer = () => {
    setPlayers(prev => [
      ...prev,
      { ...newPlayer(), name: `Player ${prev.length + 1}` },
    ]);
  };

  const removePlayer = (id: string) => {
    setPlayers(prev => (prev.length > 2 ? prev.filter(p => p.id !== id) : prev));
  };

  const reset = () => {
    setPlayers([
      { ...newPlayer(), name: 'Player 1' },
      { ...newPlayer(), name: 'Player 2' },
      { ...newPlayer(), name: 'Player 3' },
    ]);
    setSubmitted(false);
  };

  return (
    <div className="space-y-12">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div>
            <h2 className="section-header">Players</h2>
            <p className="text-sm text-muted-foreground">
              Enter every player's total buy-in and final cash-out.
            </p>
          </div>
          <label className="text-sm text-muted-foreground flex items-center gap-2">
            Currency
            <select
              value={currencyCode}
              onChange={e => setCurrencyCode(e.target.value)}
              className="min-h-[44px] rounded-xl bg-input px-3 py-2 text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {CURRENCIES.map(c => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="space-y-6 sm:space-y-3">
          {/* Header row (sm and up) */}
          <div className="hidden sm:grid grid-cols-[1fr_120px_120px_44px] gap-3 text-sm text-muted-foreground">
            <span>Name</span>
            <span className="text-right">Buy-in</span>
            <span className="text-right">Cash-out</span>
            <span />
          </div>

          {players.map((p, idx) => (
            <div
              key={p.id}
              className="grid grid-cols-[1fr_1fr_2.75rem] gap-2 sm:grid-cols-[1fr_120px_120px_44px] sm:gap-3 sm:items-center"
            >
              <Input
                type="text"
                value={p.name}
                onChange={e => updatePlayer(p.id, { name: e.target.value })}
                placeholder={`Player ${idx + 1}`}
                aria-label={`Player ${idx + 1} name`}
                className="col-span-3 h-11 sm:col-span-1"
              />
              <NumberField
                value={p.buyIn}
                symbol={symbol}
                caption="Buy-in"
                onChange={v => updatePlayer(p.id, { buyIn: v })}
                ariaLabel={`${p.name || `Player ${idx + 1}`} buy-in`}
              />
              <NumberField
                value={p.cashOut}
                symbol={symbol}
                caption="Cash-out"
                onChange={v => updatePlayer(p.id, { cashOut: v })}
                ariaLabel={`${p.name || `Player ${idx + 1}`} cash-out`}
              />
              <button
                type="button"
                onClick={() => removePlayer(p.id)}
                disabled={players.length <= 2}
                aria-label={`Remove ${p.name || `Player ${idx + 1}`}`}
                className="self-end text-muted-foreground hover:text-destructive disabled:opacity-40 disabled:cursor-not-allowed h-11 w-11 rounded-full inline-flex items-center justify-center"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row-reverse sm:justify-end">
          <Button type="button" size="lg" onClick={() => setSubmitted(true)}>Calculate settlements</Button>
          <Button type="button" size="lg" variant="secondary" onClick={addPlayer}>
            <Plus />
            Add player
          </Button>
          {showResults && (
            <Button type="button" size="lg" variant="ghost" className="text-muted-foreground" onClick={reset}>Reset</Button>
          )}
        </div>
      </div>

      {showResults && !summary && result.status === 'refused' && (
        <p role="alert" className="font-medium text-warning">
          {describeRefusal(result.reason, symbol)}
        </p>
      )}

      {showResults && summary && (
        <div className="space-y-12">
          <div>
            <h2 className="font-display mb-1 text-2xl font-semibold">Per-player profit</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Cash-out minus buy-in for each player.
            </p>
            <div>
              {result.players
                .slice()
                .sort((a, b) => b.profit - a.profit)
                .map(r => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between py-2.5"
                  >
                    <span className="font-medium">{r.name}</span>
                    <span
                      className={cn('font-semibold tabular-nums', r.profit > 0 ? 'profit' : r.profit < 0 ? 'loss' : 'text-muted-foreground')}
                    >
                      {formatProfit(r.profit, symbol)}
                    </span>
                  </div>
                ))}
            </div>
          </div>

          <div>
            <h2 className="font-display mb-1 text-2xl font-semibold">Settlements</h2>
            <p className="text-sm text-muted-foreground mb-1">
              Buy-ins {formatCurrency(summary.totalBuyIn, symbol)}, cash-outs{' '}
              {formatCurrency(summary.totalCashOut, symbol)}
            </p>
            {result.status === 'refused' ? (
              <p role="alert" className="mt-3 font-medium text-warning">
                {describeRefusal(result.reason, symbol)}
              </p>
            ) : (
              <>
                <p className="text-sm text-muted-foreground mb-4">
                  {result.transfers.length === 0
                    ? 'Nothing to settle, everyone broke even.'
                    : `${result.transfers.length} ${result.transfers.length === 1 ? 'payment settles' : 'payments settle'} the night.`}
                </p>
                <ul>
                  {result.transfers.map((t, i) => (
                    <li
                      key={i}
                      className="flex items-center min-h-[52px] gap-3"
                    >
                      <span className="font-medium">{t.fromName}</span>
                      <ArrowRight className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                      <span className="font-medium">{t.toName}</span>
                      <span className="ml-auto font-semibold tabular-nums">
                        {formatCurrency(t.amount, symbol)}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface NumberFieldProps {
  value: number;
  symbol: string;
  onChange: (v: number) => void;
  ariaLabel: string;
  /** Shown above the field on phones, which have no column headings. */
  caption: string;
}

function NumberField({ value, symbol, onChange, ariaLabel, caption }: NumberFieldProps) {
  const [text, setText] = useState(value === 0 ? '' : String(value));

  return (
    <div>
      <span aria-hidden="true" className="mb-1 block text-sm text-muted-foreground sm:hidden">{caption}</span>
      <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
        {symbol}
      </span>
      <input
        type="text"
        inputMode="decimal"
        aria-label={ariaLabel}
        value={text}
        onChange={e => {
          const next = e.target.value.replace(/[^0-9.]/g, '');
          setText(next);
          const parsed = parseFloat(next);
          onChange(Number.isFinite(parsed) ? parsed : 0);
        }}
        onBlur={() => {
          const parsed = parseFloat(text);
          setText(Number.isFinite(parsed) ? String(parsed) : '');
        }}
        placeholder="0"
        className="h-11 w-full rounded-xl bg-input py-2 pl-10 pr-3 text-right text-base font-semibold tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      </div>
    </div>
  );
}
