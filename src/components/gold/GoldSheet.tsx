import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { GoldLight } from './GoldStage';

/**
 * Gold for the pages outside the app (sign-in, the public site), which have no GoldStage.
 * Follow it with a `.black-sheet`, whose rounded top is the edge.
 */
export function GoldSheet({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className="gold-sheet">
      <div aria-hidden="true" className="gold-sheet-light"><GoldLight /></div>
      <div className={cn('on-gold relative pb-[3.25rem]', className)}>{children}</div>
    </div>
  );
}
