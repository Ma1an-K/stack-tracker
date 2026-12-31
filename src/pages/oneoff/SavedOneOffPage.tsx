import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { ArrowRight, Share2, Trash2 } from 'lucide-react';
import { useOneOffHistory } from '@/hooks/useOneOffHistory';
import { toast } from '@/hooks/use-toast';
import { formatCurrency, formatProfit } from '@/lib/settlement/format';
import { settleOneOffGame } from '@/lib/oneOff/settle';
import { summaryOf } from '@/lib/settlement/settle';
import { cn } from '@/lib/utils';
import type { SavedOneOffGame } from '@/lib/oneOff/types';
import { PlayerChip } from '@/components/players/PlayerChip';
import { registerSeats } from '@/lib/playerChips';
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
import { BigMoney } from '@/components/gold/BigMoney';
import { GoldHeader } from '@/components/gold/GoldHeader';
import { GoldPage } from '@/components/gold/GoldPage';
import { GoldSkeleton } from '@/components/gold/GoldSkeleton';
import { at } from '@/lib/gold/at';
import { buildOneOffShareText, shareText } from '@/components/oneoff/share';

export function SavedOneOffPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  // The detail page never needs the list, so it doesn't fetch it.
  const { fetchOne, remove } = useOneOffHistory({ loadList: false });
  const [saved, setSaved] = useState<SavedOneOffGame | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    if (!id) {
      setSaved(null);
      setLoadError(null);
      setLoading(false);
      return;
    }
    void fetchOne(id).then(({ game, error }) => {
      if (cancelled) return;
      if (game) registerSeats(game.players);
      setSaved(game);
      setLoadError(error);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [id, fetchOne, attempt]);

  if (loading) return <GoldSkeleton title="One-off game" height="h-48" />;


  if (!saved) {
    return (
      <GoldPage>
        <GoldHeader
          scene="oneoff-none"
          title={loadError ? "Couldn't load this game" : 'Game not found'}
          subtitle={loadError ?? 'It may have been deleted.'}
          backTo="/one-off"
        >
          {loadError ? (
            <Button variant="ink" className="mt-5 h-[3.375rem] w-full text-base" onClick={() => setAttempt(a => a + 1)}>Try again</Button>
          ) : (
            <Button asChild variant="ink" className="mt-5 h-[3.375rem] w-full text-base">
              <Link to="/one-off">Go to one-off games</Link>
            </Button>
          )}
        </GoldHeader>
      </GoldPage>
    );
  }

  const { currency } = saved;
  const nameOf = (pid: string) => saved.players.find(p => p.id === pid)?.name ?? 'Unknown';
  // Profits come from the Settlement module; the transfers are shown exactly as stored at save time, never recomputed.
  const profits = summaryOf(settleOneOffGame(saved.players, saved.payments))?.profits;
  const handleShare = () =>
    shareText(
      buildOneOffShareText({
        label: saved.label,
        played_on: saved.played_on,
        currency,
        players: saved.players,
        payments: saved.payments,
        transfers: saved.transfers,
      })
    );

  const handleDelete = async () => {
    const { error } = await remove(saved.id);
    if (error) {
      toast({ title: error, variant: 'destructive' });
      return;
    }
    navigate('/one-off');
  };

  return (
    <GoldPage>
      <GoldHeader
        scene="oneoff-saved"
        title={saved.label?.trim() || 'One-off game'}
        subtitle={format(parseISO(saved.played_on), 'EEEE d MMMM yyyy')}
        backTo="/one-off"
        chips={saved.players.map(p => ({ id: p.id, name: p.name }))}
      >
        <p className="big-money-fit mt-4"><BigMoney value={saved.players.reduce((sum, p) => sum + p.buy_in, 0)} currency={currency} fromZero /></p>
        <p className="mt-3">Put in by {saved.players.length} players</p>
      </GoldHeader>

      <div className="space-y-9 pt-5">
      <section className="row-in">
        {/* Below sm the name takes its own line above the three amounts. */}
        <div className="grid grid-cols-3 sm:grid-cols-[1fr_auto_auto_auto] items-end gap-x-3 gap-y-2 text-sm text-muted-foreground">
          <h2 className="section-header col-span-3 sm:col-span-1">Players</h2>
          <span className="text-right sm:w-24">Buy-in</span>
          <span className="text-right sm:w-24">Cash-out</span>
          <span className="text-right sm:w-24">Profit</span>
        </div>
        {saved.players.map(p => {
          const profit = profits?.get(p.id) ?? 0;
          return (
            <div
              key={p.id}
              className="grid min-h-[48px] grid-cols-3 sm:grid-cols-[1fr_auto_auto_auto] items-center gap-x-3 gap-y-1 py-2.5 tabular-nums"
            >
              <span className="col-span-3 flex min-w-0 items-center gap-3 text-base font-semibold sm:col-span-1">
                <PlayerChip id={p.id} name={p.name} size={36} />
                <span className="truncate">{p.name}</span>
              </span>
              <span className="text-right text-muted-foreground sm:w-24">{formatCurrency(p.buy_in, currency)}</span>
              <span className="text-right sm:w-24">{formatCurrency(p.cash_out, currency)}</span>
              <span className={cn('text-right font-semibold sm:w-24', profit > 0.005 ? 'profit' : profit < -0.005 ? 'loss' : 'text-muted-foreground')}>
                {formatProfit(profit, currency)}
              </span>
            </div>
          );
        })}
      </section>

      {saved.payments.length > 0 && (
        <section className="row-in" style={at(1)}>
          <h2 className="section-header pb-1">Paid during the game</h2>
          {saved.payments.map((p, i) => (
            <div key={i} className="flex min-h-[52px] items-center gap-2.5">
              <PlayerChip id={p.from_id} name={nameOf(p.from_id)} size={32} />
              <span className="font-medium">{nameOf(p.from_id)}</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              <PlayerChip id={p.to_id} name={nameOf(p.to_id)} size={32} />
              <span className="font-medium">{nameOf(p.to_id)}</span>
              <span className="ml-auto font-semibold tabular-nums">{formatCurrency(p.amount, currency)}</span>
            </div>
          ))}
        </section>
      )}

      <section className="row-in" style={at(2)}>
        <h2 className="section-header pb-1">Who pays whom</h2>
        {saved.transfers.length === 0 ? (
          <p className="text-muted-foreground">Nobody owes anything.</p>
        ) : (
          saved.transfers.map((t, i) => (
            <div key={i} className="flex min-h-[52px] items-center gap-2.5">
              <PlayerChip id={t.from_id} name={nameOf(t.from_id)} size={32} />
              <span>{`${nameOf(t.from_id)} pays ${nameOf(t.to_id)} ${formatCurrency(t.amount, currency)}`}</span>
            </div>
          ))
        )}
      </section>

      {saved.notes?.trim() && (
        <section className="space-y-1.5">
          <h2 className="section-header">Notes</h2>
          <p className="whitespace-pre-wrap">{saved.notes}</p>
        </section>
      )}

      <p className="text-sm text-muted-foreground">{`Currency: ${currency}`}</p>

      <div className="flex gap-2">
        <Button variant="secondary" size="lg" className="flex-1" onClick={handleShare}>
          <Share2 />
          Share
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="lg" className="text-muted-foreground hover:text-destructive">
              <Trash2 />
              Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this game?</AlertDialogTitle>
              <AlertDialogDescription>It will be removed from your history. This can't be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep game</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-destructive bg-none text-destructive-foreground shadow-none hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      </div>
    </GoldPage>
  );
}
