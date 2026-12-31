import { useState, useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { at } from '@/lib/gold/at';
import { hopChip } from '@/lib/gold/stage';
import { formatCurrency } from '@/lib/settlement/format';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, MoreHorizontal, Trash2, Flag, Radio, UserPlus, LogOut, Undo2, ArrowRight } from 'lucide-react';
import { BigMoney } from '@/components/gold/BigMoney';
import { GoldHeader } from '@/components/gold/GoldHeader';
import { GoldPage } from '@/components/gold/GoldPage';
import { PlayerChip } from '@/components/players/PlayerChip';
import { SwipeRow } from '@/components/motion/SwipeRow';
import { pulse } from '@/lib/motion/pulse';
import { BuyInField } from '@/components/sessions/BuyInField';
import { AddPlayerDialog } from '@/components/sessions/AddPlayerDialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { NameChip } from './NameChip';
import type { LiveGameController, RosterPlayer } from './LiveGameController';
import { roundToCent } from '@/lib/settlement/settle';

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function useElapsed(startedAt: string | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  if (!startedAt) return '';
  const mins = Math.max(0, Math.floor((now - parseISO(startedAt).getTime()) / 60_000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/* ------------------------------------------------------------------ */
/* Tracker — the running game                                          */
/* ------------------------------------------------------------------ */

interface TrackerViewProps {
  controller: LiveGameController;
  title: string;
  /** Where Back goes on a cold start. */
  backTo: string;
  /** Beside the title. */
  action?: ReactNode;
  /** Shown under the gold, before the players. */
  notice?: ReactNode;
}

export function TrackerView({ controller, title, backTo, action, notice }: TrackerViewProps) {
  const navigate = useNavigate();
  const {
    roster: players,
    createPlayer,
    canCreatePlayer,
    ownerName,
    currency,
    totalPot,
    totalBuyIn,
    seatedCount,
    addBuyIn,
    setBuyIn,
    addPlayer,
    removePlayer,
    cashOut,
    rejoin,
    addPayment,
    removePayment,
  } = controller;
  const elapsed = useElapsed(controller.startedAt);

  const [customFor, setCustomFor] = useState<RosterPlayer | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [cashOutFor, setCashOutFor] = useState<RosterPlayer | null>(null);
  const [cashOutAmount, setCashOutAmount] = useState('');
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [payFrom, setPayFrom] = useState('');
  const [payTo, setPayTo] = useState('');
  const [payAmount, setPayAmount] = useState('');

  const base = Number(controller.defaultBuyIn);
  const chips = [base, base * 2];
  const nameOf = (id: string) => players.find(p => p.id === id)?.name ?? 'Unknown';
  const seated = controller.players;
  const bench = players.filter(p => p.is_active && !seated.some(sp => sp.player_id === p.id));

  const payments = controller.payments;
  const lossOf = (sp: LiveGameController['players'][number]) =>
    sp.cash_out === undefined ? 0 : Number(sp.buy_in) - Number(sp.cash_out);

  /** More money in: the player's chip jumps on the edge of the gold. */
  const topUp = (id: string, amount: number) => {
    addBuyIn(id, amount);
    if (amount > 0) hopChip(id);
  };

  const openPayment = (from = '', amount = '') => {
    setPayFrom(from);
    setPayTo('');
    setPayAmount(amount);
    setPaymentOpen(true);
  };

  const submitCashOut = async () => {
    if (!cashOutFor) return;
    const amount = roundToCent(Math.max(0, parseFloat(cashOutAmount) || 0));
    const sp = seated.find(p => p.player_id === cashOutFor.id);
    const { error } = await cashOut(cashOutFor.id, amount);
    setCashOutFor(null);
    if (!error && sp) {
      const loss = Number(sp.buy_in) - amount;
      // Losers usually pay on the way out — offer to record it straight away.
      if (loss > 0) openPayment(cashOutFor.id, loss.toFixed(2));
    }
  };

  const submitPayment = async () => {
    const amount = roundToCent(parseFloat(payAmount) || 0);
    if (!payFrom || !payTo || payFrom === payTo || amount <= 0) return;
    const { error } = await addPayment({ from_player_id: payFrom, to_player_id: payTo, amount });
    if (!error) setPaymentOpen(false);
  };

  const openCustom = (player?: RosterPlayer) => {
    if (player) {
      setCustomFor(player);
      setCustomAmount('');
    }
  };

  return (
    <GoldPage>
      <GoldHeader
        scene="live"
        title={title}
        backTo={backTo}
        action={action}
        chips={seated.filter(sp => sp.cash_out === undefined).map(sp => ({ id: sp.player_id, name: nameOf(sp.player_id) }))}
      >
        <div className="mt-3 flex justify-between font-semibold">
          <span>On the table</span>
          <span>{seatedCount} seated</span>
        </div>
        <p className="big-money-fit mt-3"><BigMoney value={totalPot} currency={currency} fromZero /></p>
        <p className="mt-3">{elapsed} in, since {format(parseISO(controller.startedAt), 'h:mm a')}</p>
      </GoldHeader>
      {notice}

      <section className="row-in pt-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-header">Buy-ins</h2>
          <Button variant="secondary" size="sm" onClick={() => setAddOpen(true)}>
            <UserPlus />
            Add player
          </Button>
        </div>

        {seated.map(sp => {
          const player = players.find(p => p.id === sp.player_id);
          const left = sp.cash_out !== undefined;
          const name = nameOf(sp.player_id);
          return (
            <div key={sp.player_id} className="pt-5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-3 text-base font-semibold">
                  <PlayerChip id={sp.player_id} name={name} size={40} className={cn(left && 'opacity-50 grayscale')} />
                  <span className="truncate">{name}</span>
                  {left && (
                    <span className="shrink-0 text-sm font-normal text-muted-foreground">
                      Left
                    </span>
                  )}
                </span>
                {left ? (
                  <span className="text-sm tabular-nums">
                    <span className="text-muted-foreground">{formatCurrency(Number(sp.buy_in), currency)} → </span>
                    <span className="text-base font-semibold">{formatCurrency(Number(sp.cash_out), currency)}</span>
                  </span>
                ) : (
                  <BuyInField
                    value={Number(sp.buy_in)}
                    currency={currency}
                    label={`Buy-in total for ${name}`}
                    onCommit={t => setBuyIn(sp.player_id, t)}
                  />
                )}
              </div>
              {left ? (
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className={cn('flex-1 text-[0.8125rem] font-medium tabular-nums', lossOf(sp) > 0 ? 'loss' : 'profit')}>
                    {lossOf(sp) > 0 ? `Down ${formatCurrency(lossOf(sp), currency)}` : `Up ${formatCurrency(-lossOf(sp), currency)}`}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openPayment(sp.player_id, lossOf(sp) > 0 ? lossOf(sp).toFixed(2) : '')}
                  >
                    Payment
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground"
                    onClick={() => { if (player) { setCashOutFor(player); setCashOutAmount(String(sp.cash_out)); } }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground"
                    onClick={() => rejoin(sp.player_id)}
                    aria-label={`${name} rejoins`}
                  >
                    <Undo2 />
                    Rejoin
                  </Button>
                </div>
              ) : (
                <>
                  <div className="mt-2.5 grid grid-cols-4 gap-2">
                    <Button
                      variant="ghost"
                      className="h-11 bg-secondary/50 px-0 text-muted-foreground tabular-nums"
                      onClick={() => addBuyIn(sp.player_id, -base)}
                      disabled={Number(sp.buy_in) <= 0}
                      aria-label={`Remove ${base} from ${name}`}
                    >
                      {`\u2212${base}`}
                    </Button>
                    {chips.map(amt => (
                      <Button
                        key={amt}
                        variant="secondary"
                        className="h-11 px-0 tabular-nums"
                        onClick={(e) => { pulse(e.currentTarget, 'buy-in'); topUp(sp.player_id, amt); }}
                        aria-label={`Add ${amt} to ${name}`}
                      >
                        <Plus className="!size-3.5 text-gold" aria-hidden="true" />
                        {amt}
                      </Button>
                    ))}
                    <Button
                      variant="secondary"
                      className="h-11 px-0"
                      onClick={() => openCustom(player)}
                    >
                      Other
                    </Button>
                  </div>
                  <div className="-mb-1 -mr-1 mt-1 flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground"
                      onClick={() => { if (player) { setCashOutFor(player); setCashOutAmount(''); } }}
                    >
                      <LogOut />
                      Cash out {name.split(' ')[0]}
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="shrink-0 text-muted-foreground"
                          aria-label={`More options for ${name}`}
                        >
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onSelect={() => removePlayer(sp.player_id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Remove from session
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </>
              )}
            </div>
          );
        })}

        <dl className="grid grid-cols-2 gap-2 pt-6">
          <div>
            <dt className="text-sm text-muted-foreground">Total buy-ins</dt>
            <dd className="font-semibold tabular-nums">{formatCurrency(totalBuyIn, currency)}</dd>
          </div>
          <div className="text-right">
            <dt className="text-sm text-muted-foreground">On the table</dt>
            <dd className="font-semibold tabular-nums">{formatCurrency(totalPot, currency)}</dd>
          </div>
        </dl>
      </section>

      <section className="row-in pt-8" style={at(1)}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-header">Payments</h2>
          <Button variant="secondary" size="sm" onClick={() => openPayment()}>
            <Plus />
            Record payment
          </Button>
        </div>
        {payments.length === 0 ? (
          <p className="pt-1.5 text-sm text-muted-foreground">
            Cash that changes hands mid-game (like someone paying up before leaving) gets subtracted from the final settlement.
          </p>
        ) : (
          payments.map((p, i) => (
            <SwipeRow
              key={i}
              actionLabel="Remove"
              onAction={() => removePayment(i)}
              className="flex min-h-[52px] items-center gap-2 bg-background"
            >
              <PlayerChip id={p.from_player_id} name={nameOf(p.from_player_id)} size={26} />
              <span className="font-medium">{nameOf(p.from_player_id)}</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              <PlayerChip id={p.to_player_id} name={nameOf(p.to_player_id)} size={26} />
              <span className="font-medium">{nameOf(p.to_player_id)}</span>
              <span className="ml-auto font-semibold tabular-nums">{formatCurrency(Number(p.amount), currency)}</span>
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive"
                onClick={() => removePayment(i)}
                aria-label="Remove payment"
              >
                <Trash2 />
              </Button>
            </SwipeRow>
          ))
        )}
      </section>

      <p className="flex items-center gap-1.5 pb-3 pt-8 text-sm text-muted-foreground">
        <Radio className="h-4 w-4 shrink-0" aria-hidden="true" />
        Every tap saves instantly. Close the app and pick up where you left off.
      </p>

      <div className="action-bar">
        <Button
          size="lg"
          className="w-full"
          disabled={seated.length < 2}
          onClick={() => navigate(controller.endHref)}
        >
          <Flag />
          End session &amp; cash out
        </Button>
      </div>

      {/* Custom amount (the exact total is edited inline on the row) */}
      <Dialog open={!!customFor} onOpenChange={o => !o && setCustomFor(null)}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle>{customFor?.name}</DialogTitle>
            {customFor && (
              <p className="text-sm text-muted-foreground tabular-nums">
                Currently {formatCurrency(Number(seated.find(sp => sp.player_id === customFor.id)?.buy_in ?? 0), currency)} in
              </p>
            )}
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="custom-amount">Amount</Label>
            <Input
              id="custom-amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={customAmount}
              onChange={e => setCustomAmount(e.target.value)}
              autoFocus
              className="h-14 text-center text-3xl font-bold tracking-tight tabular-nums"
            />
          </div>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button
              size="lg"
              className="w-full"
              disabled={!customAmount}
              onClick={() => { if (customFor) topUp(customFor.id, parseFloat(customAmount) || 0); setCustomFor(null); }}
            >
              Add to buy-in
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Late arrival: seat someone from the bench, or (owner/admin) create and seat a new player */}
      <AddPlayerDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        bench={bench}
        canCreate={canCreatePlayer}
        ownerName={ownerName}
        baseBuyIn={base}
        currency={currency}
        onSeat={id => addPlayer(id, base)}
        onCreate={createPlayer}
      />

      {/* Cash out (player leaving) */}
      <Dialog open={!!cashOutFor} onOpenChange={o => !o && setCashOutFor(null)}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle>{cashOutFor?.name} cashes out</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="cash-out-amount">Chips they're taking</Label>
            <Input
              id="cash-out-amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={cashOutAmount}
              onChange={e => setCashOutAmount(e.target.value)}
              autoFocus
              className="h-14 text-center text-3xl font-bold tracking-tight tabular-nums"
            />
            <p className="text-xs text-muted-foreground">
              Locks their result. You can edit it until the session ends.
            </p>
          </div>
          <DialogFooter>
            <Button size="lg" className="w-full" disabled={cashOutAmount === ''} onClick={submitCashOut}>
              <LogOut />
              Cash out
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record a payment */}
      <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Record payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-[0.8125rem] font-medium text-secondary-foreground">From</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Who paid">
                {seated.map(sp => (
                  <NameChip
                    key={sp.player_id}
                    playerId={sp.player_id}
                    on={payFrom === sp.player_id}
                    onClick={() => { setPayFrom(sp.player_id); if (payTo === sp.player_id) setPayTo(''); }}
                  >
                    {nameOf(sp.player_id)}
                  </NameChip>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-[0.8125rem] font-medium text-secondary-foreground">To</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Who received it">
                {seated.filter(sp => sp.player_id !== payFrom).map(sp => (
                  <NameChip key={sp.player_id} playerId={sp.player_id} on={payTo === sp.player_id} onClick={() => setPayTo(sp.player_id)}>
                    {nameOf(sp.player_id)}
                  </NameChip>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pay-amount">Amount</Label>
              <Input
                id="pay-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={payAmount}
                onChange={e => setPayAmount(e.target.value)}
                className="h-12 text-lg tabular-nums"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              size="lg"
              className="w-full"
              disabled={!payFrom || !payTo || payFrom === payTo || !(roundToCent(parseFloat(payAmount) || 0) > 0)}
              onClick={submitPayment}
            >
              Save payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </GoldPage>
  );
}
