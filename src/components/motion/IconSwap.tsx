import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface IconSwapProps {
  /** Show `to` instead of `from`. */
  swapped: boolean;
  from: ReactNode;
  to: ReactNode;
  className?: string;
}

/**
 * Two icons in one slot that crossfade through a blur and a small scale when the
 * slot changes meaning (Copy to a tick and back), instead of snapping.
 */
export function IconSwap({ swapped, from, to, className }: IconSwapProps) {
  return (
    <span className={cn('icon-swap', className)} data-swapped={swapped || undefined} aria-hidden="true">
      <span>{from}</span>
      <span>{to}</span>
    </span>
  );
}
