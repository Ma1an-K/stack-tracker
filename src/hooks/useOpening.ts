import { useCallback, useEffect, useState } from 'react';
import { useBooted } from '@/lib/boot';

/**
 * A page's opening animation: put the first value on `data-open`. It starts once the
 * page has something to show and the loading screen is gone, and plays once per visit.
 * Call the second value to cut it short.
 */
export function useOpening(ready: boolean, ms = 1200): [true | undefined, () => void] {
  const booted = useBooted();
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing || !ready || !booted) return;
    const done = setTimeout(() => setPlaying(false), ms);
    return () => clearTimeout(done);
  }, [playing, ready, booted, ms]);
  const end = useCallback(() => setPlaying(false), []);
  return [playing || undefined, end];
}
