import { Link } from 'react-router-dom';
import { KeyRound, Plus } from 'lucide-react';
import { GoldHeader } from '@/components/gold/GoldHeader';
import { GoldPage } from '@/components/gold/GoldPage';
import { Button } from '@/components/ui/button';

const TITLE = 'Play with the same crew?';
const PITCH = 'A homegame keeps running standings, badges and history for everyone.';

function Actions({ gold = false }: { gold?: boolean }) {
  return (
    <div className="mt-5 grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-2">
      <Button asChild variant={gold ? 'ink' : 'default'} className="h-[3.375rem]">
        <Link to="/welcome/host">
          <Plus />
          Start a homegame
        </Link>
      </Button>
      <Button asChild variant={gold ? 'inkQuiet' : 'secondary'} className="h-[3.375rem]">
        <Link to="/welcome/join">
          <KeyRound />
          Join with code
        </Link>
      </Button>
    </div>
  );
}

/** Offers to start or join a homegame, further down a page that is about something else. */
export function StartOrJoinCard({ className }: { className?: string }) {
  return (
    <section aria-labelledby="start-or-join-title" className={className}>
      <h2 id="start-or-join-title" className="section-header">{TITLE}</h2>
      <p className="mt-1 text-muted-foreground">{PITCH}</p>
      <Actions />
    </section>
  );
}

/** The same offer as a whole page, for tabs that need a homegame. */
export function StartOrJoinPage() {
  return (
    <GoldPage>
      <GoldHeader scene="start-or-join" title={TITLE} subtitle={PITCH}>
        <Actions gold />
      </GoldHeader>
    </GoldPage>
  );
}
