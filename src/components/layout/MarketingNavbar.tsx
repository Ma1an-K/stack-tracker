import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** The public site's bar. It stays gold, like the app's own header. */
export function MarketingNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Escape closes the mobile menu.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const links: Array<
    { label: string; href: string } | { label: string; to: string }
  > = [
    { label: 'Features', href: isHome ? '#features' : '/#features' },
    { label: 'How it works', href: isHome ? '#how-it-works' : '/#how-it-works' },
    { label: 'FAQ', href: isHome ? '#faq' : '/#faq' },
    { label: 'Settlement calculator', to: '/poker-settlement-calculator' },
    { label: 'Hand calculator', to: '/poker-hand-calculator' },
  ];

  const linkClass = 'pressable rounded-full px-3 py-2.5 text-sm font-medium hover:bg-[hsl(var(--ink)/0.08)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring';
  const row = (className: string) =>
    links.map((l) =>
      'href' in l ? (
        <a key={l.href} href={l.href} onClick={() => setOpen(false)} className={className}>{l.label}</a>
      ) : (
        <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className={className}>{l.label}</Link>
      ),
    );

  return (
    <header className={cn('on-gold fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] transition-colors duration-200', (scrolled || open) && 'bg-[var(--field)]')}>
      <a href="#main" className="skip-link">Skip to content</a>
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-[1120px] items-center justify-between px-5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <img src="/icon-192x192.png" alt="Stack Tracker logo" width={36} height={36} className="h-9 w-9 rounded-[10px]" />
          <span className="text-[1.0625rem] font-semibold tracking-tight">Stack Tracker</span>
        </Link>

        <div className="hidden items-center lg:flex">{row(linkClass)}</div>

        <div className="hidden items-center gap-1 lg:flex">
          <Link to="/auth" className={linkClass}>Sign in</Link>
          <Button asChild variant="ink"><Link to="/auth?mode=signup">Get started</Link></Button>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="-mr-2.5 rounded-full p-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="marketing-menu"
        >
          {open ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
        </button>
      </nav>

      {open && (
        <div id="marketing-menu" className="reveal-mask px-5 pb-6 sm:px-6 lg:hidden">
          <div className="flex flex-col pt-1">
            {row('py-3 text-lg font-medium')}
            <Link to="/auth" onClick={() => setOpen(false)} className="py-3 text-lg font-medium">Sign in</Link>
            <Button asChild variant="ink" className="mt-3 h-[3.375rem] text-base">
              <Link to="/auth?mode=signup" onClick={() => setOpen(false)}>Get started, it's free</Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
