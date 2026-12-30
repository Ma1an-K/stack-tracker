import { cn } from '@/lib/utils';

interface DrawnCheckProps {
  /** Draw the stroke in when this turns true; false shows the finished check with no motion. */
  draw?: boolean;
  className?: string;
  strokeWidth?: number;
}

/** A checkmark whose stroke draws itself, for the moment something succeeds. */
export function DrawnCheck({ draw = true, className, strokeWidth = 2.5 }: DrawnCheckProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-draw={draw || undefined}
      className={cn('drawn-check h-4 w-4 shrink-0', className)}
    >
      <path pathLength={1} d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
