import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Check, Loader2 } from 'lucide-react';
import { useAuthContext } from '@/contexts/AuthContext';
import { usePlayers } from '@/hooks/usePlayers';
import { usePlayerClaims } from '@/hooks/usePlayerClaims';
import { useInstallNudge } from '@/contexts/InstallNudgeContext';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { PlayerChip } from '@/components/players/PlayerChip';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const linkClass =
  'min-h-11 self-center rounded-lg px-3 text-sm text-muted-foreground hover:text-foreground ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/**
 * "Which one is you?": straight after joining, link the account to a player so
 * results show under My Stats. Names only (no game counts) to avoid another query.
 * Members' claims still go to the host for approval (requestClaim toasts the result).
 */
export function WhoAreYouPage() {
  const { homegame } = useAuthContext();
  const navigate = useNavigate();
  const { players, loading } = usePlayers(homegame?.id);
  const { requestClaim, myRequests, loading: claimsLoading } = usePlayerClaims(homegame?.id);
  const { firstSuccess } = useInstallNudge();
  const [picked, setPicked] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  if (!homegame) return <Navigate to="/" replace />;

  const unclaimed = players.filter((p) => p.user_id === null);

  const claim = async () => {
    if (!picked) return;
    // myRequests covers every homegame, so an empty list means this is the account's first claim.
    const isFirstClaim = !claimsLoading && myRequests.length === 0;
    setClaiming(true);
    const { error } = await requestClaim(picked);
    setClaiming(false);
    if (error) return;
    firstSuccess('claim', isFirstClaim);
    navigate('/', { replace: true });
  };

  const notListed = () => {
    toast({ title: "You're in", description: 'Ask your host to add you, then claim your name from Players.' });
    navigate('/', { replace: true });
  };

  return (
    <AuthScreen eyebrow={homegame.name} headline="Which one is you?">
      <p className="mb-6 text-sm text-muted-foreground">
        This links your results to your account, so they show up under My Stats.
      </p>

      {loading ? (
        <div className="flex justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading players" />
        </div>
      ) : unclaimed.length === 0 ? (
        <p className="text-muted-foreground">
          Nobody here is waiting to be claimed yet.
        </p>
      ) : (
        <ul className="-mx-2.5 grid gap-1" aria-label="Players">
          {unclaimed.map((p) => {
            const selected = picked === p.id;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setPicked(p.id)}
                  className={cn(
                    'pressable flex min-h-12 w-full items-center gap-3 rounded-2xl py-1.5 pl-2.5 pr-3 text-left',
                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    selected ? 'gold-fill' : 'hover:bg-card'
                  )}
                >
                  <PlayerChip id={p.id} name={p.name} size={36} />
                  <span className="min-w-0 flex-1 truncate py-2 text-base font-semibold">{p.name}</span>
                  <Check aria-hidden="true" className={cn('h-5 w-5', selected ? 'opacity-100' : 'opacity-0')} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <button type="button" onClick={notListed} className={cn(linkClass, 'mt-2')}>
        I'm not on the list
      </button>

      <div className="mt-auto grid gap-2 pt-8">
        <Button type="button" size="lg" className="w-full" disabled={!picked || claiming} onClick={claim}>
          {claiming && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          That's me
        </Button>
        <button type="button" onClick={() => navigate('/', { replace: true })} className={linkClass}>
          Skip, I'm just watching
        </button>
      </div>
    </AuthScreen>
  );
}
