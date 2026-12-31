import type { ReactNode } from 'react';
import { useOpening } from '@/hooks/useOpening';
import { cn } from '@/lib/utils';

/** A page with gold at the top. Its .gold-in and .row-in parts come in once. */
export function GoldPage({ ready = true, className, children }: { ready?: boolean; className?: string; children: ReactNode }) {
  const [opening] = useOpening(ready);
  return <div className={cn('px-1.5 md:px-0', className)} data-open={opening}>{children}</div>;
}
