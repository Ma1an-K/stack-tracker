import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { motionLevel, noteSeen, resetFamiliarityCache, seenCount } from './familiarity';
import { rubberBand } from './rubberBand';

describe('rubberBand', () => {
  it('follows less the further you pull, and never passes the limit', () => {
    const near = rubberBand(20, 100);
    const far = rubberBand(200, 100);
    expect(near).toBeGreaterThan(0);
    expect(near).toBeLessThan(20);
    expect(far).toBeGreaterThan(near);
    expect(rubberBand(100_000, 100)).toBeLessThan(100);
  });

  it('is zero for no pull', () => {
    expect(rubberBand(0, 100)).toBe(0);
    expect(rubberBand(-5, 100)).toBe(0);
  });
});

describe('familiarity', () => {
  // Node's own (unconfigured) localStorage shadows jsdom's, so each test gets a stub.
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    });
    resetFamiliarityCache();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    resetFamiliarityCache();
  });

  it('steps motion down from full to brief to none as it is seen', () => {
    const level = () => motionLevel('page:sessions', { fullUntil: 2, briefUntil: 4 });
    expect(level()).toBe('full');
    noteSeen('page:sessions');
    noteSeen('page:sessions');
    expect(level()).toBe('brief');
    noteSeen('page:sessions');
    noteSeen('page:sessions');
    expect(level()).toBe('none');
  });

  it('never drops confirmations below brief', () => {
    for (let i = 0; i < 50; i++) noteSeen('pulse:copy');
    expect(motionLevel('pulse:copy', { floor: 'brief' })).toBe('brief');
  });

  it('remembers counts across reloads and survives corrupt storage', () => {
    noteSeen('a');
    resetFamiliarityCache();
    expect(seenCount('a')).toBe(1);
    localStorage.setItem('st:motion-seen', '{not json');
    resetFamiliarityCache();
    expect(seenCount('a')).toBe(0);
  });
});
