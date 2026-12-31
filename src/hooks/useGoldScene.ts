import { useLayoutEffect, type DependencyList } from 'react';
import { leaveScene, showScene, type Measure, type Scene } from '@/lib/gold/stage';

/**
 * Puts gold at the top of this page. `build` measures the page and says where the gold
 * ends and where the chips are. A new `key` moves everything to the new scene; when only
 * `deps` change, the scene is lined up with the page again without a fuss.
 */
export function useGoldScene(key: string, build: (measure: Measure) => Scene | null, deps: DependencyList): void {
  useLayoutEffect(() => {
    showScene({ key, build });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `build` is new each render; deps say when it matters
  }, [key, ...deps]);
  useLayoutEffect(() => leaveScene, []);
}
