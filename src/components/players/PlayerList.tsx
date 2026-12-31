import { EditableChip } from '@/components/players/ChipPicker';
import { PlayerChip } from '@/components/players/PlayerChip';
import { useState } from 'react';
import { at } from '@/lib/gold/at';
import { ActionError, Player } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { UserPlus, Trash2, Loader2, Hand } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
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

interface PlayerListProps {
  players: Player[];
  loading: boolean;
  isOwner: boolean;
  currentUserId?: string;
  onAddPlayer: (name: string) => Promise<{ error: ActionError }>;
  onUpdatePlayer: (id: string, updates: Partial<Player>) => Promise<{ error: ActionError }>;
  onDeletePlayer: (id: string) => Promise<{ error: ActionError }>;
  onRequestClaim?: (playerId: string) => Promise<{ error: ActionError }>;
  hasRequestedPlayer?: (playerId: string) => boolean;
  onChipSaved?: () => void;
}

export function PlayerList({
  players,
  loading,
  isOwner,
  currentUserId,
  onAddPlayer,
  onUpdatePlayer,
  onDeletePlayer,
  onRequestClaim,
  hasRequestedPlayer,
  onChipSaved,
}: PlayerListProps) {
  const [newPlayerName, setNewPlayerName] = useState('');
  const [adding, setAdding] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerName.trim()) return;

    setAdding(true);
    const { error } = await onAddPlayer(newPlayerName);
    setAdding(false);
    
    if (!error) {
      setNewPlayerName('');
    }
  };

  const handleRequestClaim = async (playerId: string) => {
    if (!onRequestClaim) return;
    setClaimingId(playerId);
    await onRequestClaim(playerId);
    setClaimingId(null);
  };

  const isMyPlayer = (player: Player) => player.user_id === currentUserId;
  // Members: once you hold a player here, or have a claim waiting for approval,
  // "This is me" is no longer offered on the others (prevents accidental second
  // claims). Owners/admins keep it, so they can also link bookkeeping players
  // such as "dealer tips".
  const hasMyPlayer = !!currentUserId && players.some(isMyPlayer);
  const hasPendingClaim = !!hasRequestedPlayer && players.some((p) => hasRequestedPlayer(p.id));
  const canClaim = !!onRequestClaim && (isOwner || (!hasMyPlayer && !hasPendingClaim));

  if (loading) {
    return (
      <div className="space-y-3 pt-5" aria-busy="true" aria-label="Loading players">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full rounded-full" />
        ))}
      </div>
    );
  }

  return (
    <div>
      {isOwner && (
        <div className="row-in pt-5">
            <form onSubmit={handleAddPlayer} className="flex gap-2">
              <Input
                placeholder="Player name"
                autoComplete="off"
                enterKeyHint="done"
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                aria-label="New player name"
                className="flex-1"
              />
              <Button type="submit" disabled={adding || !newPlayerName.trim()}>
                {adding ? <Loader2 className="animate-spin" /> : <UserPlus />}
                Add
              </Button>
            </form>
        </div>
      )}

      <section className="row-in pt-6" style={at(1)} aria-label="Players">
          {players.length === 0 ? (
            <p className="text-muted-foreground">
              {isOwner ? 'No players yet. Add your first player above.' : 'No players yet.'}
            </p>
          ) : (
            <div>
              {players.map((player) => (
                <div
                  key={player.id}
                  className="flex min-h-[60px] flex-wrap items-center gap-x-1.5 py-2"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    {isOwner || isMyPlayer(player) ? (
                      <EditableChip
                        id={player.id}
                        name={player.name}
                        mine={isMyPlayer(player)}
                        size={40}
                        className={cn(!player.is_active && 'opacity-45 grayscale')}
                        onSaved={onChipSaved}
                      />
                    ) : (
                      <PlayerChip id={player.id} name={player.name} size={40} className={cn(!player.is_active && 'opacity-45 grayscale')} />
                    )}
                    <span className={cn('truncate text-base font-semibold', !player.is_active && 'text-muted-foreground line-through decoration-muted-foreground/40')}>
                      {player.name}
                      {!player.is_active && <span className="sr-only"> (inactive)</span>}
                    </span>
                    {isMyPlayer(player) && <span className="shrink-0 text-sm text-gold">You</span>}
                    {player.user_id && !isMyPlayer(player) && <span className="shrink-0 text-sm text-muted-foreground">Claimed</span>}
                  </div>
                  
                  {/* Under the name on phones, so the name keeps its room. */}
                  {!player.user_id && onRequestClaim && (canClaim || hasRequestedPlayer?.(player.id)) && (
                    <div className="max-[479px]:order-last max-[479px]:w-full max-[479px]:pl-[3.375rem]">
                      {hasRequestedPlayer?.(player.id) ? (
                        <span className="text-sm text-muted-foreground">Pending</span>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRequestClaim(player.id)}
                          disabled={claimingId === player.id}
                        >
                          {claimingId === player.id ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              <span className="sr-only">Sending claim</span>
                            </>
                          ) : (
                            <>
                              <Hand />
                              This is me
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  )}

                  <div className="flex shrink-0 items-center gap-1.5">
                    {isOwner && (
                      <div className="flex min-h-[44px] items-center gap-2 px-1">
                        <Label htmlFor={`active-${player.id}`} className="hidden text-sm font-normal text-muted-foreground min-[400px]:block">
                          Active
                        </Label>
                        <Switch
                          id={`active-${player.id}`}
                          checked={player.is_active}
                          aria-label={`${player.name} is active`}
                          onCheckedChange={(checked) => 
                            onUpdatePlayer(player.id, { is_active: checked })
                          }
                        />
                      </div>
                    )}
                    
                    {isOwner && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={`Delete ${player.name}`} className="text-muted-foreground hover:text-destructive">
                            <Trash2 />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete {player.name}?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete {player.name}? This will fail if they have session history.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => onDeletePlayer(player.id)}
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
              ))}
            </div>
          )}
      </section>
    </div>
  );
}
