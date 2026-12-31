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
    <article>
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        aria-controls={contentId}
        className="row-plain pressable min-h-[72px]"
      >
        <span className="w-10 shrink-0 text-center leading-tight">
          <span className="block text-[1.375rem] font-semibold tabular-nums tracking-tight">{format(parseISO(session.date), 'd')}</span>
          <span className="block text-[0.8125rem] text-muted-foreground">{format(parseISO(session.date), 'MMM')}</span>
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {top && topProfit > 0 ? (
              <>
                <PlayerChip id={top.player_id} name={top.player.name} size={26} />
                <span className="truncate font-semibold">{top.player.name}</span>
                <span className="profit shrink-0 font-semibold tabular-nums">{formatProfit(topProfit, currency)}</span>
              </>
            ) : (
              <span className="truncate font-semibold">Nobody finished up</span>
            )}
          </div>
          <div className="mt-1 flex min-w-0 items-center gap-2 whitespace-nowrap text-sm text-muted-foreground">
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
          className={cn('h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200', expanded && 'rotate-180')}
          aria-hidden="true"
        />
        <span className="sr-only">{expanded ? 'Hide details' : 'Show results and settlements'}</span>
      </button>

      <Expand open={expanded} id={contentId}>
        <div className="space-y-6 pb-8 pt-2">
          <Button asChild variant="secondary" className="w-full">
            <Link to={`/recap/${session.id}`}>
              <Crown />
              See the recap
            </Link>
          </Button>

          {session.notes && (
            <p className="text-sm text-muted-foreground">{session.notes}</p>
          )}

          {/* Results - Ledger style */}
          <div className="space-y-1">
            <h3 className="section-header">Results</h3>
            <div>
              {sorted.map((sp) => {
                  const profit = profitOf(sp);
                  return (
                    <div
                      key={sp.id}
                      className="flex min-h-[48px] items-center justify-between gap-2"
                    >
                      <span className="flex min-w-0 items-center gap-2.5 font-medium">
                        <PlayerChip id={sp.player_id} name={sp.player.name} size={32} />
                        <span className="truncate">{sp.player.name}</span>
                      </span>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="hidden sm:block text-xs text-muted-foreground tabular-nums">
                          {formatCurrency(Number(sp.buy_in), currency)} → {formatCurrency(Number(sp.cash_out), currency)}
                        </span>
                        <span className={`font-semibold tabular-nums ${profit >= 0 ? 'profit' : 'loss'}`}>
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
            <div className="space-y-1">
              <h3 className="section-header">Paid during game</h3>
              <div>
                {payments.map(p => (
                  <div
                    key={p.id}
                    className="flex min-h-[48px] items-center gap-2"
                  >
                    <PlayerChip id={p.from_player_id} name={p.from_player.name} size={26} />
                    <span className="font-medium">{p.from_player.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                    <PlayerChip id={p.to_player_id} name={p.to_player.name} size={26} />
                    <span className="font-medium">{p.to_player.name}</span>
                    <span className="ml-auto font-semibold tabular-nums">
                      {formatCurrency(Number(p.amount), currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Remaining settlements */}
          {(summary || refusal) && (
            <div className="space-y-1">
              <h3 className="section-header">
                {payments.length > 0 ? 'Remaining settlements' : 'Settlements'}
              </h3>
              {summary && (
                <p className="text-sm text-muted-foreground tabular-nums">
                  Buy-ins {formatCurrency(summary.totalBuyIn, currency)} · Cash-outs{' '}
                  {formatCurrency(summary.totalCashOut, currency)}
                </p>
              )}
              {refusal ? (
                <p className="text-sm text-muted-foreground">
                  {refusal}
                </p>
              ) : transfers.length > 0 ? (
                <div>
                  {transfers.map((transfer, i) => (
                    <div
                      key={i}
                      className="flex min-h-[48px] items-center gap-2"
                    >
                      <PlayerChip id={transfer.from.id} name={transfer.from.name} size={26} />
                      <span className="font-medium">{transfer.from.name}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                      <PlayerChip id={transfer.to.id} name={transfer.to.name} size={26} />
                      <span className="font-medium">{transfer.to.name}</span>
                      <span className="ml-auto font-semibold tabular-nums">
                        {formatCurrency(transfer.amount, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {payments.length > 0 ? 'All settled during the game' : 'Nobody owes anything'}
                </p>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2">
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
