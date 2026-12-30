import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PlayerChip } from '@/components/players/PlayerChip';
import { ActionError, SessionWithPlayers } from '@/types/database';
import { Button } from '@/components/ui/button';
import { format, parseISO } from 'date-fns';
import { ChevronDown, Crown, Edit, Trash2, CheckCircle2, ArrowRight, Share2, Loader2 } from 'lucide-react';
import { DrawnCheck } from '@/components/motion/DrawnCheck';
import { Expand } from '@/components/motion/Expand';
import { IconSwap } from '@/components/motion/IconSwap';
import { useFlash } from '@/hooks/useFlash';
import { pulse } from '@/lib/motion/pulse';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { formatCurrency, formatProfit } from '@/lib/settlement/format';
import { describeRefusal, summaryOf, transfersOf } from '@/lib/settlement/settle';
import { settleSession } from '@/lib/sessions/settle';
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

interface SessionCardProps {
  session: SessionWithPlayers;
  currency: string;
  homegameName?: string;
  onEdit?: () => void;
  onDelete?: () => Promise<{ error: ActionError }>;
  onMarkSettled?: (settled: boolean) => Promise<{ error: ActionError }>;
  /** Open on first render (e.g. the session that was just logged). */
  defaultExpanded?: boolean;
  /** Rows are remembered data being refreshed: hold off Edit/Delete/Settle until they're current. */
  actionsDisabled?: boolean;
}

export function SessionCard({
  session,
  currency,
  homegameName,
  onEdit,
  onDelete,
  onMarkSettled,
  defaultExpanded = false,
  actionsDisabled = false,
}: SessionCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [settling, setSettling] = useState(false);
  const contentId = `session-${session.id}`;

  // Settled while this card was on screen: the badge's check draws itself once.
  const [justSettled, setJustSettled] = useState(false);

  const handleMarkSettled = async (button: HTMLElement) => {
    if (!onMarkSettled) return;
    const settle = !session.is_settled;
    setSettling(true);
    const { error } = await onMarkSettled(settle);
    setSettling(false);
    if (error) return;
    setJustSettled(settle);
    if (settle) pulse(button, 'settle');
  };
  const [copied, flashCopied] = useFlash();

  const payments = session.session_payments ?? [];
  const settlement = settleSession(session.session_players, payments);
  const transfers = transfersOf(settlement);
  const refusal = settlement.status === 'refused' ? describeRefusal(settlement.reason, currency) : null;
  // An unbalanced Session still has its totals and Profits; only an invalid Player leaves none,
  // and then the card shows the raw Cash-out minus Buy-in rather than $0 for everyone.
  const summary = summaryOf(settlement);
  const profitOf = (sp: SessionWithPlayers['session_players'][number]) =>
    summary ? (summary.profits.get(sp.player_id) ?? 0) : Number(sp.cash_out) - Number(sp.buy_in);
  const totalPot = summary?.totalBuyIn ?? 0;

  const buildShareText = () => {
    const dateStr = format(parseISO(session.date), 'EEEE, MMM d, yyyy');
    const lines: string[] = [`🃏 ${homegameName ? homegameName + ' — ' : ''}${dateStr}`];

    // Settlements
    if (payments.length > 0) {
      lines.push('', '✅ Paid during game:');
      payments.forEach(p => {
        lines.push(`  ${p.from_player.name} → ${p.to_player.name}: ${currency}${Number(p.amount).toFixed(2)}`);
      });
    }

    if (refusal) {
      lines.push('', `⚠️ ${refusal}`);
    } else if (transfers.length > 0) {
      lines.push('', payments.length > 0 ? '💸 Remaining settlements:' : '💸 Settlements:');
      transfers.forEach(t => {
        lines.push(`  ${t.from.name} → ${t.to.name}: ${currency}${t.amount.toFixed(2)}`);
      });
    } else if (payments.length > 0) {
      lines.push('', '💸 All settled during the game');
    }

    return lines.join('\n');
  };

  const handleShare = async (button: HTMLElement) => {
    const text = buildShareText();

    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (e) {
        // User cancelled or share failed, fall through to copy
        if ((e as DOMException).name === 'AbortError') return;
      }
    }

    // Fallback: copy to clipboard
    try {
      await navigator.clipboard.writeText(text);
      flashCopied();
      pulse(button, 'copy');
    } catch {
      toast({ title: 'Failed to copy', variant: 'destructive' });
    }
  };

  const sorted = [...session.session_players].sort((a, b) => profitOf(b) - profitOf(a));
  const top = sorted[0];
  const topProfit = top ? profitOf(top) : 0;

  return (
    <article className={cn('surface overflow-hidden transition-colors', expanded && 'border-gold/30')}>
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        aria-controls={contentId}
        className="flex w-full min-h-[72px] items-center gap-3 p-4 text-left transition-colors hover:bg-accent/40 focus:outline-none focus-visible:bg-accent/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-border/70 bg-secondary/60 leading-none">
          <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-gold">{format(parseISO(session.date), 'MMM')}</span>
          <span className="font-display text-[1.35rem] font-semibold tabular-nums">{format(parseISO(session.date), 'd')}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {top && topProfit > 0 ? (
              <>
                <PlayerChip id={top.player_id} name={top.player.name} size={26} />
                <span className="truncate font-semibold">{top.player.name}</span>
                <span className="profit shrink-0 text-sm font-semibold tabular-nums">{formatProfit(topProfit, currency)}</span>
              </>
            ) : (
              <span className="truncate font-semibold">Nobody finished up</span>
            )}
          </div>
          <div className="mt-1 flex min-w-0 items-center gap-2 whitespace-nowrap text-[0.8125rem] text-muted-foreground">
            <span className="truncate tabular-nums">
              {format(parseISO(session.date), 'EEE')}, {session.session_players.length} players, {formatCurrency(totalPot, currency)}
            </span>
          </div>
        </div>
        {session.is_settled && (
          <span className="inline-flex shrink-0 items-center text-success">
            <DrawnCheck draw={justSettled} strokeWidth={3} className="h-4 w-4" />
            <span className="sr-only">Settled</span>
          </span>
        )}
        <ChevronDown
          className={cn('h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200', expanded && 'rotate-180 text-gold')}
          aria-hidden="true"
        />
        <span className="sr-only">{expanded ? 'Hide details' : 'Show results and settlements'}</span>
      </button>

      <Expand open={expanded} id={contentId}>
        <div className="space-y-5 border-t border-border/50 p-4 pt-4">
          <Button asChild variant="outline" className="w-full">
            <Link to={`/recap/${session.id}`}>
              <Crown className="text-gold" />
              See the recap
            </Link>
          </Button>

          {session.notes && (
            <p className="text-sm text-muted-foreground">{session.notes}</p>
          )}

          {/* Results - Ledger style */}
          <div className="space-y-3">
            <span className="section-header">Results</span>
            <div className="rounded-xl border border-border/50 bg-muted/40 divide-y divide-border/50">
              {sorted.map((sp) => {
                  const profit = profitOf(sp);
                  return (
                    <div
                      key={sp.id}
                      className="flex items-center justify-between gap-2 px-3 py-2.5"
                    >
                      <span className="flex min-w-0 items-center gap-2.5 text-sm font-medium">
                        <PlayerChip id={sp.player_id} name={sp.player.name} size={28} />
                        <span className="truncate">{sp.player.name}</span>
                      </span>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="hidden sm:block text-xs text-muted-foreground tabular-nums">
                          {formatCurrency(Number(sp.buy_in), currency)} → {formatCurrency(Number(sp.cash_out), currency)}
                        </span>
                        <span className={`font-semibold text-sm tabular-nums ${profit >= 0 ? 'profit' : 'loss'}`}>
                          {formatProfit(profit, currency)}
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Paid during game */}
          {payments.length > 0 && (
            <div className="space-y-3">
              <span className="section-header">Paid during game</span>
              <div className="space-y-2">
                {payments.map(p => (
                  <div
                    key={p.id}
                    className="flex min-h-[44px] items-center gap-2 px-3 py-2.5 rounded-xl bg-muted/40 text-sm"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
                    <PlayerChip id={p.from_player_id} name={p.from_player.name} size={26} />
                    <span className="font-medium">{p.from_player.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                    <PlayerChip id={p.to_player_id} name={p.to_player.name} size={26} />
                    <span className="font-medium">{p.to_player.name}</span>
                    <span className="ml-auto font-semibold tabular-nums text-muted-foreground">
                      {formatCurrency(Number(p.amount), currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Remaining settlements */}
          {(summary || refusal) && (
            <div className="space-y-3">
              <span className="section-header">
                {payments.length > 0 ? 'Remaining settlements' : 'Settlements'}
              </span>
              {summary && (
                <p className="px-1 text-xs text-muted-foreground tabular-nums">
                  Buy-ins {formatCurrency(summary.totalBuyIn, currency)} · Cash-outs{' '}
                  {formatCurrency(summary.totalCashOut, currency)}
                </p>
              )}
              {refusal ? (
                <p className="text-sm text-muted-foreground px-3 py-2.5 rounded-xl bg-muted/40">
                  {refusal}
                </p>
              ) : transfers.length > 0 ? (
                <div className="space-y-2">
                  {transfers.map((transfer, i) => (
                    <div
                      key={i}
                      className="flex min-h-[44px] items-center gap-2 px-3 py-2.5 rounded-xl bg-muted/40 text-sm"
                    >
                      <PlayerChip id={transfer.from.id} name={transfer.from.name} size={26} />
                      <span className="font-medium">{transfer.from.name}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                      <PlayerChip id={transfer.to.id} name={transfer.to.name} size={26} />
                      <span className="font-medium">{transfer.to.name}</span>
                      <span className="ml-auto font-semibold text-gold tabular-nums">
                        {formatCurrency(transfer.amount, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground px-3 py-2.5 rounded-xl bg-muted/40">
                  {payments.length > 0 ? 'All settled during the game' : 'Nobody owes anything'}
                </p>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2 border-t border-border/50 pt-4">
            <Button variant="secondary" onClick={(e) => handleShare(e.currentTarget)}>
              <IconSwap swapped={copied} from={<Share2 />} to={<DrawnCheck draw={copied} />} />
              {copied ? 'Copied' : 'Share'}
            </Button>
            {onMarkSettled && (
              <Button
                variant={session.is_settled ? 'secondary' : 'default'}
                onClick={(e) => handleMarkSettled(e.currentTarget)}
                disabled={settling || actionsDisabled}
              >
                {settling ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}
                {session.is_settled ? 'Unsettle' : 'Mark settled'}
              </Button>
            )}
            {onEdit && (
              <Button variant="ghost" onClick={onEdit} disabled={actionsDisabled}>
                <Edit />
                Edit
              </Button>
            )}
            {onDelete && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" className="text-destructive hover:text-destructive" disabled={actionsDisabled}>
                    <Trash2 />
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this session?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete this session? This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => onDelete()}
                      className="bg-destructive bg-none text-destructive-foreground shadow-none hover:bg-destructive/90"
                    >
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>
      </Expand>
    </article>
  );
}
