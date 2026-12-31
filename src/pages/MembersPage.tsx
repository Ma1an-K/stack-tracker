import { useAuthContext } from '@/contexts/AuthContext';
import { useHomegameMembers } from '@/hooks/useHomegameMembers';
import { Button } from '@/components/ui/button';
import { usePlayers } from '@/hooks/usePlayers';
import { PlayerChip } from '@/components/players/PlayerChip';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { UserMinus, Shield, ShieldOff } from 'lucide-react';
import { GoldHeader } from '@/components/gold/GoldHeader';
import { GoldPage } from '@/components/gold/GoldPage';
import { GoldSkeleton } from '@/components/gold/GoldSkeleton';
import { at } from '@/lib/gold/at';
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export function MembersPage() {
  const { homegame, isOwner, user, currentHomegame } = useAuthContext();
  const { members, loading, removeMember, updateMemberRole } = useHomegameMembers(homegame?.id);

  const { players } = usePlayers(homegame?.id);

  // Only the original owner can promote/demote
  const isOriginalOwner = currentHomegame?.role === 'owner';

  if (loading) return <GoldSkeleton title="Members" />;

  const roleName: Record<string, string> = { owner: 'Owner', admin: 'Admin' };

  return (
    <GoldPage>
      <GoldHeader
        scene="members"
        title="Members"
        subtitle={`${members.length} ${members.length === 1 ? 'person' : 'people'} at this table`}
        chips={members.flatMap((m) => players.filter((p) => p.user_id === m.user_id))}
      />

      <section className="row-in pt-4" aria-label="Members">
          {members.length === 0 ? (
            <p className="py-4 text-muted-foreground">
              No members yet.
            </p>
          ) : (
            <div>
              {members.map((member) => {
                // Only a member who has claimed a Player has a chip.
                const player = players.find((p) => p.user_id === member.user_id);
                return (
                <div
                  key={member.id}
                  className="flex min-h-[64px] items-center gap-3.5 py-2"
                >
                  {player ? (
                    <PlayerChip id={player.id} name={player.name} size={40} />
                  ) : (
                    <Avatar className="flex-shrink-0">
                      <AvatarFallback className="bg-secondary font-semibold">
                        {member.profile?.username?.charAt(0).toUpperCase() || '?'}
                      </AvatarFallback>
                    </Avatar>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="truncate text-base font-semibold">
                        {member.profile?.display_name || member.profile?.username || 'Unknown'}
                      </span>
                      {member.user_id === user?.id && (
                        <span className="shrink-0 text-sm text-gold">You</span>
                      )}
                      {roleName[member.role] && <span className="shrink-0 text-sm text-muted-foreground">{roleName[member.role]}</span>}
                    </div>
                    <span className="block truncate text-sm text-muted-foreground">
                      {member.profile?.username}#{member.profile?.discriminator}
                    </span>
                  </div>

                  <div className="flex items-center gap-0.5 flex-shrink-0">
                    {/* Admin toggle - only original owner can do this */}
                    {isOriginalOwner && member.role !== 'owner' && member.user_id !== user?.id && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          {member.role === 'admin' ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Remove admin"
                              className="text-gold hover:text-gold/80"
                              onClick={() => updateMemberRole(member.id, 'member')}
                            >
                              <ShieldOff />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Make admin"
                              className="text-muted-foreground hover:text-gold"
                              onClick={() => updateMemberRole(member.id, 'admin')}
                            >
                              <Shield />
                            </Button>
                          )}
                        </TooltipTrigger>
                        <TooltipContent>
                          {member.role === 'admin' ? 'Remove admin' : 'Make admin'}
                        </TooltipContent>
                      </Tooltip>
                    )}

                    {/* Remove member - owners and admins can do this */}
                    {isOwner && member.role !== 'owner' && member.user_id !== user?.id && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label="Remove member" className="text-muted-foreground hover:text-destructive">
                            <UserMinus />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Remove member?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to remove {member.profile?.display_name || member.profile?.username} from this homegame?
                              They will need a new invite code to rejoin.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => removeMember(member.id)}
                              className="bg-destructive bg-none text-destructive-foreground shadow-none hover:bg-destructive/90"
                            >
                              Remove
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          )}
      </section>

      <section className="row-in pt-8" style={at(2)} aria-labelledby="roles-title">
        <h2 id="roles-title" className="section-header">Who can do what</h2>
        <dl className="mt-3 space-y-3">
          {[
            ['Owner', 'Everything, and picks the admins.'],
            ['Admin', 'Everything except picking admins.'],
            ['Member', 'Sees everything and logs sessions.'],
          ].map(([role, can]) => (
            <div key={role} className="grid grid-cols-[5.5rem_1fr]">
              <dt className="font-semibold">{role}</dt>
              <dd className="text-muted-foreground">{can}</dd>
            </div>
          ))}
        </dl>
      </section>
    </GoldPage>
  );
}
