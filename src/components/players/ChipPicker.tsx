import { useState } from 'react';
import { Loader2, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { logError } from '@/lib/errorLog';
import { CLAYS, chipHolders, chipOf, setChip, useRosterVersion, type ClayName } from '@/lib/playerChips';
import { cn } from '@/lib/utils';
import { PlayerChip } from './PlayerChip';

interface EditableChipProps {
  id: string;
  name: string;
  /** The signed-in user's own Player: worded as "your", and marked with a pencil. */
  mine?: boolean;
  size?: number;
  className?: string;
  onSaved?: () => void;
}

/** A Player's chip that opens the picker. */
export function EditableChip({ id, name, mine = false, size = 36, className, onSaved }: EditableChipProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={mine ? 'Change your chip' : `Change ${name}'s chip`}
        className="pressable relative shrink-0 rounded-full after:absolute after:-inset-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <PlayerChip id={id} name={name} size={size} className={cn('block', className)} />
        {mine && (
          <span aria-hidden="true" className="absolute -bottom-0.5 -right-0.5 grid h-4 w-4 place-items-center rounded-full bg-gold text-background ring-2 ring-background">
            <Pencil className="h-2.5 w-2.5" strokeWidth={2.75} />
          </span>
        )}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <ChipPicker id={id} name={name} mine={mine} onDone={() => { setOpen(false); onSaved?.(); }} />
        </DialogContent>
      </Dialog>
    </>
  );
}

const labelOf = (clay: ClayName) => clay[0].toUpperCase() + clay.slice(1).replace(/-/g, ' ');

function ChipPicker({ id, name, mine, onDone }: { id: string; name: string; mine: boolean; onDone: () => void }) {
  useRosterVersion();
  const current = chipOf(id).clay.name;
  const [picked, setPicked] = useState<ClayName>(current);
  const [saving, setSaving] = useState(false);
  const holders = chipHolders(id);

  const save = async () => {
    if (picked === current) return onDone();
    setSaving(true);
    const { error } = await supabase.rpc('set_player_chip', { p_player_id: id, p_chip: picked });
    setSaving(false);
    if (error) {
      logError({ kind: 'save_failed', action: 'ChipPicker.save', error });
      toast({ title: "Chip didn't save", description: 'Check your connection and try again.', variant: 'destructive' });
      return;
    }
    setChip(id, picked);
    onDone();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{mine ? 'Choose your chip' : `Choose ${name}'s chip`}</DialogTitle>
        <DialogDescription>Everyone in the homegame sees it.</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col items-center gap-2" data-open="">
        {/* Keyed, so a new choice lands like a chip put down. */}
        <PlayerChip key={picked} id={id} name={name} clay={picked} size={104} className="open-chip" />
        <p className="text-sm font-medium" aria-live="polite">{labelOf(picked)}</p>
      </div>
      <div role="radiogroup" aria-label="Chips" className="grid grid-cols-6 gap-x-1 gap-y-2">
        {CLAYS.map(({ name: clay }) => {
          const others = holders.get(clay) ?? [];
          return (
            <button
              key={clay}
              type="button"
              role="radio"
              aria-checked={clay === picked}
              aria-label={others.length > 0 ? `${labelOf(clay)}, used by ${others.join(' and ')}` : labelOf(clay)}
              onClick={() => setPicked(clay)}
              className="pressable flex min-w-0 flex-col items-center rounded-xl pb-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className={cn('rounded-full border-2 p-0.5 transition-colors', clay === picked ? 'border-gold' : 'border-transparent')}>
                <PlayerChip id={id} name={name} clay={clay} size={42} className="block" />
              </span>
              <span className="h-4 max-w-full truncate text-[0.6875rem] text-muted-foreground">
                {others.length > 1 ? `${others.length} players` : others[0]}
              </span>
            </button>
          );
        })}
      </div>
      <Button size="lg" className="w-full" onClick={save} disabled={saving}>
        {saving && <Loader2 className="animate-spin" />}
        Use this chip
      </Button>
    </>
  );
}
