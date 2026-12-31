import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** Nothing here yet, and what to do about it. For a part of a page; a whole empty page uses GoldHeader. */
export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('py-3', className)}>
      <h2 className="text-base font-semibold">{title}</h2>
      {description && <p className="mt-1 max-w-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
