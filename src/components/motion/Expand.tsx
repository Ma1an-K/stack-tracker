import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ExpandProps {
  open: boolean;
  id?: string;
  className?: string;
  children: ReactNode;
}

const CLOSE_MS = 320;

/**
 * Grows and shrinks its content in place instead of popping it in. The children
 * are only mounted while open (or closing), so a long list of collapsed rows stays
 * cheap, and the bottom edge is masked soft while it moves.
 */
export function Expand({ open, id, className, children }: ExpandProps) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  // The open state is written straight to the DOM so the collapsed size is laid
  // out first and the browser has two sizes to transition between.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!first.current) void el.offsetHeight;
    first.current = false;
    el.toggleAttribute('data-open', open);
  }, [open, mounted]);

  // Unmount once closed. transitionend does it on time; the timer covers browsers
  // that skip the transition.
  useEffect(() => {
    if (open) return;
    const timer = setTimeout(() => setMounted(false), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [open]);

  return (
    <div
      ref={ref}
      id={id}
      className={cn('expand', className)}
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget && e.propertyName === 'grid-template-rows' && !open) setMounted(false);
      }}
    >
      <div>{mounted && children}</div>
    </div>
  );
}
