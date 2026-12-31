import { ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { Header } from './Header';
import { Navigation } from './Navigation';
import { LiveSessionProvider } from '@/contexts/LiveSessionContext';
import { OneOffGameProvider } from '@/contexts/OneOffGameContext';
import { InstallNudgeProvider } from '@/contexts/InstallNudgeContext';
import { TourProvider } from '@/contexts/TourContext';
import { LiveSessionBar } from '@/components/sessions/LiveSessionBar';
import { OfflineBanner } from '@/components/common/OfflineBanner';
import { GoldStage } from '@/components/gold/GoldStage';
import { useGoldOn } from '@/lib/gold/stage';

interface MainLayoutProps {
  children: ReactNode;
}

// Scroll offsets per path, so Back returns to where you were and a fresh tab
// always opens at the top (the <main> element is the shared scroll container).
const scrollMemory = new Map<string, number>();

export function MainLayout({ children }: MainLayoutProps) {
  const { pathname } = useLocation();
  const navType = useNavigationType();
  const mainRef = useRef<HTMLElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const gold = useGoldOn();
  const lastPath = useRef(pathname);

  useLayoutEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    if (lastPath.current !== pathname) {
      scrollMemory.set(lastPath.current, el.scrollTop);
      lastPath.current = pathname;
    }
    el.scrollTop = navType === 'POP' ? scrollMemory.get(pathname) ?? 0 : 0;
  }, [pathname, navType]);

  // After an in-app navigation, move focus to the new screen so screen readers
  // start reading it (instead of staying on the tab that was pressed). Skipped
  // on first load, and when something inside the page already took focus.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const el = mainRef.current;
    if (!el) return;
    const active = document.activeElement;
    if (active && active !== document.body && el.contains(active) && active !== el) return;
    el.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <LiveSessionProvider>
      <TourProvider>
        <OneOffGameProvider>
          <InstallNudgeProvider>
            <div ref={shellRef} data-gold={gold || undefined} className="flex flex-col h-full overflow-x-hidden md:block md:relative bg-background">
              <a href="#main" className="skip-link">Skip to content</a>
              <Header />
              <main
                id="main"
                tabIndex={-1}
                ref={mainRef}
                className="relative z-[1] flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain pt-[calc(var(--header-h)+env(safe-area-inset-top))] main-pb md:absolute md:inset-0 md:ml-60"
                style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
              >
                <GoldStage scroller={mainRef} shell={shellRef} />
                <div className="pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-4 md:px-8 md:pt-8 min-h-full">
                  {/* Measured by the gold layer: anything here that changes height moves the gold with it. */}
                  <div data-page>
                    <OfflineBanner />
                    <LiveSessionBar />
                    <div key={pathname} className={`mx-auto w-full ${pathname === '/calculator' ? 'max-w-5xl' : 'max-w-3xl'}`}>
                      {children}
                    </div>
                  </div>
                </div>
              </main>
            </div>
            <Navigation />
          </InstallNudgeProvider>
        </OneOffGameProvider>
      </TourProvider>
    </LiveSessionProvider>
  );
}
