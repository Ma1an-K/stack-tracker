import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { GoldSheet } from '@/components/gold/GoldSheet';
import { useOpening } from '@/hooks/useOpening';

/**
 * Full-screen frame for sign-in and first-run screens: the question on gold, the answer on black.
 * `top` replaces the brand link, e.g. with a back button and progress bar in host setup.
 */
export function AuthScreen({ eyebrow, headline, top, children }: { eyebrow?: string; headline: ReactNode; top?: ReactNode; children: ReactNode }) {
  const [opening] = useOpening(true);
  return (
    <div className="fixed inset-0 overflow-y-auto overflow-x-hidden bg-background" data-open={opening}>
      <main className="flex min-h-full flex-col">
        <GoldSheet className="mx-auto w-full max-w-sm px-6 pt-[calc(env(safe-area-inset-top)+1.5rem)]">
          {top ?? (
            <Link to="/" className="mb-7 inline-flex items-center gap-2.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Stack Tracker home">
              <img src="/icon-192x192.png" alt="" className="h-9 w-9 rounded-[10px]" />
              <span className="font-semibold">Stack Tracker</span>
            </Link>
          )}
          {eyebrow && <p className="gold-in mb-2">{eyebrow}</p>}
          <h1 className="gold-in font-display text-[2.5rem] font-semibold leading-[1.05]">{headline}</h1>
        </GoldSheet>
        <div className="black-sheet flex flex-1 flex-col">
          <div className="mx-auto flex w-full max-w-sm flex-1 flex-col px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-7">{children}</div>
        </div>
      </main>
    </div>
  );
}
