import { Skeleton } from '@/components/ui/skeleton';
import { GoldLedge } from './GoldLedge';

/** A gold page still loading: its title, and rows to come. Appears only if loading takes a moment. */
export function GoldSkeleton({ title, height = 'h-40' }: { title: string; height?: string }) {
  return (
    <div className="late-in px-1.5 md:px-0" aria-busy="true" aria-label="Loading">
      <header className="on-gold"><h1 className="page-title">{title}</h1></header>
      <GoldLedge scene="loading" className={height} />
      <div className="space-y-4 pt-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-3.5">
            <Skeleton className="h-10 w-10 rounded-full" />
            <Skeleton className="h-5 flex-1" />
          </div>
        ))}
      </div>
    </div>
  );
}
