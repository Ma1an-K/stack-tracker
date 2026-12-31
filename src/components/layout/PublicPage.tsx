import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { GoldSheet } from '@/components/gold/GoldSheet';
import { Button } from '@/components/ui/button';
import { useOpening } from '@/hooks/useOpening';
import { cn } from '@/lib/utils';
import { MarketingNavbar } from './MarketingNavbar';

/** The side margins and width every public page shares. */
export const publicWidth = 'mx-auto w-full max-w-[1120px] px-5 sm:px-6 lg:px-8';

const FOOTER_LINKS = [
  ['Settlement calculator', '/poker-settlement-calculator'],
  ['Hand calculator', '/poker-hand-calculator'],
  ['About', '/about'],
  ['Privacy', '/privacy'],
  ['Sign in', '/auth'],
];

export function PublicFooter() {
  return (
    <footer className="pb-[max(2rem,env(safe-area-inset-bottom))] pt-12 text-sm text-muted-foreground">
      <div className={cn(publicWidth, 'flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between')}>
        <Link to="/" className="flex items-center gap-2.5 hover:text-foreground">
          <img src="/icon-192x192.png" alt="" className="h-7 w-7 rounded-lg" />
          <span>Stack Tracker, the poker homegame manager</span>
        </Link>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
          {FOOTER_LINKS.map(([label, to]) => (
            <Link key={to} to={to} className="inline-flex min-h-[44px] items-center hover:text-foreground">{label}</Link>
          ))}
        </nav>
      </div>
      <p className={cn(publicWidth, 'mt-4')}>&copy; {new Date().getFullYear()} Stack Tracker. All rights reserved.</p>
    </footer>
  );
}

/** The last thing on a public page: gold again, and one thing to do. */
export function PublicCTA({ title, body, action }: { title: string; body: string; action: string }) {
  return (
    <div className="gold-sheet overflow-hidden rounded-[1.75rem]">
      <div className="on-gold relative p-7 sm:p-10">
        <h2 className="font-display text-[2rem] font-semibold leading-tight sm:text-4xl">{title}</h2>
        <p className="mt-2 max-w-md text-lg">{body}</p>
        <Button asChild variant="ink" className="mt-6 h-[3.375rem] px-7 text-base">
          <Link to="/auth?mode=signup">{action}</Link>
        </Button>
      </div>
    </div>
  );
}

interface PublicPageProps {
  title: ReactNode;
  lede?: ReactNode;
  /** Text pages are narrower than the calculators. */
  narrow?: boolean;
  children: ReactNode;
}

/** A public page: its title on gold, the rest on black. */
export function PublicPage({ title, lede, narrow, children }: PublicPageProps) {
  const [opening] = useOpening(true);
  const width = cn(publicWidth, narrow && 'max-w-[46rem]');
  return (
    <div className="min-h-dvh overflow-x-hidden bg-background text-foreground" data-open={opening}>
      <MarketingNavbar />
      <GoldSheet className={cn(width, 'pt-[calc(env(safe-area-inset-top)+6.5rem)] lg:pt-32')}>
        <h1 className="gold-in font-display max-w-3xl text-[2.5rem] font-semibold leading-[1.05] sm:text-6xl">{title}</h1>
        {lede && <p className="gold-in mt-4 max-w-2xl text-lg leading-relaxed">{lede}</p>}
      </GoldSheet>
      <div className="black-sheet">
        <main id="main" tabIndex={-1} className={cn(width, 'pb-8 pt-8 focus:outline-none')}>{children}</main>
        <PublicFooter />
      </div>
    </div>
  );
}
