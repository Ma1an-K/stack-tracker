import { Check, Plus } from 'lucide-react';
import { IconSwap } from '@/components/motion/IconSwap';
import { PlayerChip } from '@/components/players/PlayerChip';
import { cn } from '@/lib/utils';

/** Large tappable name chip used for seat selection and payment pickers. */
export function NameChip({ on, onClick, children, disabled, playerId }: { /** Shows this Player's chip. */ playerId?: string; on: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={on}
      className={cn(
        'pressable inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40',
        on ? 'gold-fill border-transparent text-primary-foreground' : 'border-border/80 bg-secondary/70 hover:border-gold/40 hover:bg-accent'
      )}
    >
      {playerId && <PlayerChip id={playerId} size={30} className="-ml-2.5" />}
      {playerId && children}
      <IconSwap swapped={on} from={<Plus className="h-4 w-4 text-gold" />} to={<Check className="h-4 w-4" />} />
      {!playerId && children}
    </button>
  );
}
