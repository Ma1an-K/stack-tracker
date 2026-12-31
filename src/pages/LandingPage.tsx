import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuthContext } from '@/contexts/AuthContext';
import { GetTheApp } from '@/components/install/GetTheApp';
import { GoldSheet } from '@/components/gold/GoldSheet';
import { MarketingNavbar } from '@/components/layout/MarketingNavbar';
import { PublicCTA, PublicFooter, publicWidth } from '@/components/layout/PublicPage';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { useOpening } from '@/hooks/useOpening';
import { at } from '@/lib/gold/at';
import { cn } from '@/lib/utils';

/* ---------- data ---------- */

const features = [
  {
    title: 'Every session, written down',
    body: 'Log every buy-in, rebuy and cash-out. Every home poker night is saved with dates, players and results.',
  },
  {
    title: 'Who pays who, worked out',
    body: 'Our settlement calculator works out who owes whom in the fewest possible transfers. No more arguing at 2 a.m.',
  },
  {
    title: 'Standings',
    body: 'Ranked by profit, ROI and sessions played. See where you sit against the regulars.',
  },
  {
    title: 'Your own stats',
    body: 'Lifetime profit, per-session averages, biggest wins and losses, and the trend for every player.',
  },
  {
    title: 'Badges',
    body: 'Heaters, cold streaks, tournament wins and more. Keep your homegame fun with unlockable badges.',
  },
  {
    title: 'Private homegames',
    body: 'Invite-only games with shareable codes. Owners and admins manage members, sessions and permissions.',
  },
  {
    title: 'On your Home Screen',
    body: 'Add Stack Tracker to your home screen and it runs like a native app, full-screen and offline-friendly.',
  },
  {
    title: 'Only your group sees it',
    body: 'Each homegame is isolated. Only invited members can see the sessions, results and standings.',
  },
];

const steps = [
  {
    title: 'Create a homegame',
    body: 'Name your poker night, pick an icon, and you’re ready. Free forever, no card required.',
  },
  {
    title: 'Invite your players',
    body: 'Share an invite code with your regulars. They sign up, join your game, and appear on the leaderboard.',
  },
  {
    title: 'Log sessions, settle debts',
    body: 'After the game, enter buy-ins and cash-outs. Stack Tracker calculates who pays whom.',
  },
];

const faqs = [
  {
    q: 'Is Stack Tracker free?',
    a: 'Yes. Stack Tracker is completely free for players and homegame owners. No subscriptions, no ads, no card required.',
  },
  {
    q: 'Do I need to install anything?',
    a: 'No. It works in any modern browser on iPhone, Android, Mac or PC. You can optionally install it as a PWA on your home screen for a full-screen, app-like experience.',
  },
  {
    q: 'How does the settlement calculator work?',
    a: 'After a session, enter each player’s total buy-ins and final stack. Stack Tracker figures out who owes whom with the minimum number of transfers, so instead of six people paying six others, you might only need two payments to settle everything.',
  },
  {
    q: 'Can I run multiple homegames?',
    a: 'Absolutely. Each homegame has its own members, sessions, leaderboard and stats. Switch between them from the header menu.',
  },
  {
    q: 'Is my data private?',
    a: 'Yes. Homegames are invite-only: only the people with your invite code can see the sessions, standings and settlements for your private poker game.',
  },
];

/* ---------- sections ---------- */

const heading = 'font-display text-4xl font-semibold leading-[1.08] sm:text-5xl';

/** The app itself, in a plain black phone. */
function Phone({ shot, alt, className }: { shot: string; alt: string; className?: string }) {
  return (
    <div className={cn('rounded-[2.6rem] bg-[hsl(24_14%_3%)] p-2', className)}>
      <img src={`/landing/${shot}.webp`} alt={alt} width={780} height={1688} decoding="async" className="block w-full rounded-[2.1rem]" />
    </div>
  );
}

function Hero() {
  return (
    <GoldSheet className={cn(publicWidth, '!pb-0 pt-[calc(env(safe-area-inset-top)+6.5rem)] lg:pt-28')}>
      <div className="grid gap-x-12 lg:grid-cols-[1fr_20rem] lg:items-end">
        <div className="lg:self-center lg:pb-24">
          <h1 className="gold-in font-display [text-wrap:nowrap] text-[min(2.75rem,10.6vw)] font-semibold leading-[1.04] sm:text-7xl lg:text-[5.25rem]">
            Track every hand.<br />Settle every debt.
          </h1>
          <p className="gold-in mt-5 max-w-lg text-lg leading-relaxed" style={at(2)}>
            Log your home poker nights, work out who pays who, and keep standings, stats and badges for everyone who plays.
          </p>
          <div className="gold-in mt-7 flex flex-col gap-2.5 sm:flex-row" style={at(4)}>
            <Button asChild variant="ink" className="h-[3.375rem] px-7 text-base">
              <Link to="/auth?mode=signup">Get started, it's free</Link>
            </Button>
            <Button asChild variant="inkQuiet" className="h-[3.375rem] px-7 text-base">
              <a href="#how-it-works">See how it works</a>
            </Button>
          </div>
          <p className="gold-in mt-4" style={at(5)}>No credit card, no ads. Works on iPhone and Android.</p>
          {/* Laptops only: a QR code to open it on a phone. Renders nothing elsewhere. */}
          <div className="gold-in on-black mt-7 hidden w-fit rounded-[1.75rem] p-5 lg:block lg:empty:hidden" style={at(6)}>
            <GetTheApp variant="hero" />
          </div>
        </div>
        {/* Standing in the gold, its foot behind the black. */}
        <div className="gold-in mt-10 h-[25rem] overflow-hidden sm:h-[30rem] lg:mt-4 lg:h-[36rem]" style={at(3)}>
          <Phone shot="home" alt="Stack Tracker's home screen: your profit so far, and the last game" className="mx-auto w-[17rem] sm:w-[20rem]" />
        </div>
      </div>
    </GoldSheet>
  );
}

function Features() {
  return (
    <section id="features" className={cn(publicWidth, 'scroll-mt-16 pt-20 lg:pt-28')}>
      <h2 className={cn(heading, 'max-w-xl')}>Everything your homegame needs</h2>
      <div className="mt-12 grid gap-x-16 gap-y-14 lg:grid-cols-[1fr_1fr]">
        <dl className="grid content-start gap-x-10 gap-y-9 sm:grid-cols-2">
          {features.map((f) => (
            <div key={f.title}>
              <dt className="text-lg font-semibold">{f.title}</dt>
              <dd className="mt-1.5 leading-relaxed text-muted-foreground">{f.body}</dd>
            </div>
          ))}
        </dl>
        <div className="flex justify-center gap-4 lg:gap-6">
          <Phone shot="standings" alt="Standings, with the top three on a podium" className="w-1/2 max-w-[16rem] self-start !bg-card" />
          <Phone shot="stats" alt="One player's profit over time" className="mt-14 w-1/2 max-w-[16rem] self-start !bg-card" />
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how-it-works" className={cn(publicWidth, 'scroll-mt-16 pt-24 lg:pt-32')}>
      <h2 className={cn(heading, 'max-w-xl')}>Running your poker night in 3 steps</h2>
      <ol className="mt-12 grid gap-10 lg:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title}>
            <span aria-hidden="true" className="block text-6xl font-bold leading-none tracking-tight text-gold">{i + 1}</span>
            <h3 className="mt-4 text-xl font-semibold">{s.title}</h3>
            <p className="mt-1.5 max-w-sm leading-relaxed text-muted-foreground">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function FAQ() {
  return (
    <section id="faq" className={cn(publicWidth, 'grid scroll-mt-16 gap-x-16 gap-y-8 pt-24 lg:grid-cols-[0.8fr_1.2fr] lg:pt-32')}>
      <h2 className={heading}>Frequently asked questions</h2>
      <Accordion type="single" collapsible defaultValue="faq-0">
        {faqs.map((f, i) => (
          <AccordionItem key={i} value={`faq-${i}`} className="border-0">
            <AccordionTrigger className="gap-4 py-4 text-left text-lg font-semibold hover:no-underline">{f.q}</AccordionTrigger>
            <AccordionContent className="max-w-xl pb-5 text-base leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

/* ---------- root ---------- */

/** Signed in but no homegame yet (e.g. straight after confirming email): point at setup. */
function FinishSetupBanner() {
  const { user, homegame } = useAuthContext();
  if (!user || homegame) return null;
  return (
    <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 mx-auto max-w-md page-enter">
      <Link
        to="/auth"
        className="pressable flex min-h-[56px] items-center gap-3 rounded-[1.25rem] bg-popover px-4 py-3"
      >
        <span className="min-w-0 flex-1 text-sm">
          <span className="block font-semibold">You're signed in</span>
          <span className="text-muted-foreground">Create or join a homegame to get started.</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-gold">
          Continue <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </Link>
    </div>
  );
}

export function LandingPage() {
  const [opening] = useOpening(true);
  return (
    <div className="min-h-dvh overflow-x-hidden bg-background text-foreground" data-open={opening}>
      <MarketingNavbar />
      <FinishSetupBanner />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <Hero />
        <div className="black-sheet">
          <Features />
          <HowItWorks />
          <FAQ />
          <div className={cn(publicWidth, 'pt-24')}>
            <PublicCTA title="Ready for your best homegame yet?" body="Free forever for players and organisers. Setup takes under a minute." action="Get started, it's free" />
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
