import { useState } from 'react';
import { useAuthContext } from '@/contexts/AuthContext';
import { useInviteCodes } from '@/hooks/useInviteCodes';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { Plus, Copy, Trash2, Loader2, Share2 } from 'lucide-react';
import { GoldHeader } from '@/components/gold/GoldHeader';
import { GoldPage } from '@/components/gold/GoldPage';
import { GoldSkeleton } from '@/components/gold/GoldSkeleton';
import { DrawnCheck } from '@/components/motion/DrawnCheck';
import { IconSwap } from '@/components/motion/IconSwap';
import { pulse } from '@/lib/motion/pulse';
import { useFlash } from '@/hooks/useFlash';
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
import { format } from 'date-fns';
import { publicOrigin } from '@/lib/platform';
import { at } from '@/lib/gold/at';
import { cn } from '@/lib/utils';
import type { InviteCode } from '@/types/database';

export function InviteCodesPage() {
  const { homegame, isOwner } = useAuthContext();
  const { inviteCodes, loading, createInviteCode, deactivateInviteCode, deleteInviteCode } = useInviteCodes(homegame?.id);
  const [creating, setCreating] = useState(false);

  const handleCreateCode = async () => {
    setCreating(true);
    await createInviteCode();
    setCreating(false);
  };

  const [copied, flashCopied] = useFlash();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopyCode = async (code: string, button: HTMLElement) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      flashCopied();
      pulse(button, 'copy');
    } catch {
      toast({ title: 'Failed to copy', variant: 'destructive' });
    }
  };

  // Native share sheet with a ready-to-send message; falls back to copying it.
  const handleShareCode = async (code: string) => {
    // The link carries the code so it's filled in on sign-up; the code is repeated in
    // plain text in case the link is opened somewhere the prefill can't follow.
    const url = `${publicOrigin()}/auth?mode=signup&code=${encodeURIComponent(code)}`;
    const text = `Join ${homegame?.name ?? 'our homegame'} on Stack Tracker: ${url} (invite code ${code}).`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Stack Tracker invite', text });
        return;
      } catch (e) {
        if ((e as DOMException).name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: 'Invite copied', description: 'Paste it into your group chat.' });
    } catch {
      toast({ title: 'Failed to copy', variant: 'destructive' });
    }
  };

  if (!isOwner) {
    return (
      <GoldPage>
        <GoldHeader scene="invites-owners" title="Invites" subtitle="Only homegame owners and admins can create invite codes. Ask yours for one." />
      </GoldPage>
    );
  }

  if (loading) return <GoldSkeleton title="Invites" height="h-56" />;

  // The newest code that works is the one to send; the rest are a list.
  const newest = inviteCodes.find((c) => c.is_active);
  const others = inviteCodes.filter((c) => c !== newest);

  const copyIcon = (code: string) => {
    const done = copied && copiedCode === code;
    return <IconSwap swapped={done} from={<Copy />} to={<DrawnCheck draw={done} />} />;
  };

  return (
    <GoldPage>
      <GoldHeader
        scene={newest ? 'invites' : 'invites-none'}
        title="Invites"
        subtitle={newest ? undefined : 'Create a code, then share it straight to your group chat.'}
        action={newest && <DeleteCode code={newest.code} className="-mr-3" onDelete={() => deleteInviteCode(newest.id)} />}
      >
        {newest ? (
          <>
            <p className="invite-code mt-5"><code>{newest.code}</code></p>
            <p className="mt-3 tabular-nums">{usesOf(newest)}</p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Button variant="ink" className="h-[3.375rem] text-base" onClick={() => handleShareCode(newest.code)}>
                <Share2 />
                Share invite
              </Button>
              <Button variant="inkQuiet" className="h-[3.375rem] text-base" onClick={(e) => handleCopyCode(newest.code, e.currentTarget)}>
                {copyIcon(newest.code)}
                {copied && copiedCode === newest.code ? 'Copied' : 'Copy code'}
              </Button>
            </div>
          </>
        ) : (
          <Button variant="ink" className="mt-5 h-[3.375rem] w-full text-base" onClick={handleCreateCode} disabled={creating}>
            {creating ? <Loader2 className="animate-spin" /> : <Plus />}
            Create invite code
          </Button>
        )}
      </GoldHeader>

      {newest && (
        <div className="row-in pt-5">
          <Button variant="secondary" size="lg" className="w-full" onClick={handleCreateCode} disabled={creating}>
            {creating ? <Loader2 className="animate-spin" /> : <Plus />}
            Create invite code
          </Button>
        </div>
      )}

      {others.length > 0 && (
        <section className="row-in pt-8" style={at(1)} aria-labelledby="other-codes">
          <h2 id="other-codes" className="section-header">{newest ? 'Other codes' : 'Old codes'}</h2>
          <ul className="pt-1">
            {others.map((code) => (
              <li key={code.id} className="flex min-h-[64px] items-center gap-1 py-1.5">
                <div className={cn('min-w-0 flex-1', !code.is_active && 'opacity-60')}>
                  <code className="block font-sans text-lg font-semibold tracking-[0.12em]">{code.code}</code>
                  <span className="text-sm text-muted-foreground tabular-nums">{code.is_active ? usesOf(code) : 'Switched off'}</span>
                </div>
                {code.is_active && (
                  <>
                    <Button variant="ghost" size="icon" aria-label={`Share code ${code.code}`} onClick={() => handleShareCode(code.code)}><Share2 /></Button>
                    <Button variant="ghost" size="icon" aria-label={`Copy code ${code.code}`} onClick={(e) => handleCopyCode(code.code, e.currentTarget)}>{copyIcon(code.code)}</Button>
                  </>
                )}
                <DeleteCode code={code.code} className="-mr-2 text-muted-foreground hover:text-destructive" onDelete={() => deleteInviteCode(code.id)} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </GoldPage>
  );
}

/** "Used 3 of 20 times, created 4 Jan 2026" */
function usesOf(code: InviteCode): string {
  const day = (iso: string) => format(new Date(iso), 'd MMM yyyy');
  return [
    code.max_uses ? `Used ${code.uses_count} of ${code.max_uses} times` : null,
    code.expires_at ? `expires ${day(code.expires_at)}` : `created ${day(code.created_at)}`,
  ]
    .filter(Boolean)
    .join(', ')
    .replace(/^./, (c) => c.toUpperCase());
}

function DeleteCode({ code, className, onDelete }: { code: string; className?: string; onDelete: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" className={className} aria-label={`Delete code ${code}`}>
          <Trash2 />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete code {code}?</AlertDialogTitle>
          <AlertDialogDescription>
            Anyone holding this code won't be able to join with it. This can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onDelete}
            className="bg-destructive bg-none text-destructive-foreground shadow-none hover:bg-destructive/90"
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
