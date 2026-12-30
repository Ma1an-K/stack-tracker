/**
 * Frequency of use: the more often someone has seen a piece of motion, the less of
 * it they get. Counts live in one localStorage entry, per device.
 */
const STORAGE_KEY = 'st:motion-seen';

export type MotionLevel = 'full' | 'brief' | 'none';

interface LevelOptions {
  /** Times seen before the motion drops from full to brief. */
  fullUntil?: number;
  /** Times seen before it drops from brief to none. */
  briefUntil?: number;
  /** Feedback that must never disappear (a success confirmation) stops at 'brief'. */
  floor?: 'brief' | 'none';
}

let counts: Record<string, number> | null = null;

function load(): Record<string, number> {
  if (counts) return counts;
  counts = {};
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object') {
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof value === 'number' && Number.isFinite(value)) counts[key] = value;
      }
    }
  } catch {
    // Blocked or corrupt storage: start from zero, motion plays in full.
  }
  return counts;
}

export function seenCount(key: string): number {
  return load()[key] ?? 0;
}

export function noteSeen(key: string): void {
  const all = load();
  all[key] = (all[key] ?? 0) + 1;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Counting is best-effort.
  }
}

export function motionLevel(key: string, { fullUntil = 3, briefUntil = 12, floor = 'none' }: LevelOptions = {}): MotionLevel {
  const seen = seenCount(key);
  if (seen < fullUntil) return 'full';
  if (seen < briefUntil || floor === 'brief') return 'brief';
  return 'none';
}

/** Test hook: forget the in-memory copy so the next read comes from storage. */
export function resetFamiliarityCache(): void {
  counts = null;
}
