import { act, render, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** boot.ts reads #boot once, on load, so each test loads it fresh. */
async function load() {
  document.body.innerHTML = '<div id="boot"></div>';
  vi.resetModules();
  const boot = await import('./boot');
  const { useOpening } = await import('@/hooks/useOpening');
  const { SplashScreen } = await import('@/components/common/SplashScreen');
  return { ...boot, useOpening, SplashScreen, el: document.getElementById('boot')! };
}
/** Long enough for the first frame to be drawn. */
const FRAMES = 50;
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('loading screen', () => {
  it('lifts once nothing holds it, then leaves the page', async () => {
    const { releaseBoot, isBooted, el } = await load();
    expect(isBooted()).toBe(false);
    releaseBoot();
    await wait(FRAMES);
    expect(isBooted()).toBe(true);
    expect(el).toHaveAttribute('data-leaving');
    await wait(300);
    expect(el.hidden).toBe(true);
  });

  it('stays up while a screen is loading, including when one hands over to the next', async () => {
    const { releaseBoot, isBooted, SplashScreen } = await load();
    const view = render(<SplashScreen key="auth" />);
    releaseBoot();
    await wait(2000);
    expect(isBooted()).toBe(false);
    view.rerender(<SplashScreen key="page" />);
    await wait(2000);
    expect(isBooted()).toBe(false);
    view.rerender(<p>Page</p>);
    await wait(FRAMES);
    expect(isBooted()).toBe(true);
  });

  it('waits for the chips to land, but not forever', async () => {
    const { releaseBoot, isBooted, el } = await load();
    el.getAnimations = () => [{ animationName: 'boot-drop', finished: new Promise(() => {}) }] as unknown as Animation[];
    releaseBoot();
    await wait(2000);
    expect(isBooted()).toBe(false);
    await wait(700);
    expect(isBooted()).toBe(true);
  });

  it('waits for the chips even when the app is ready before the first frame', async () => {
    const { releaseBoot, isBooted, el } = await load();
    let drawn = false;
    requestAnimationFrame(() => (drawn = true));
    // As in Safari: no animations exist until a frame has been drawn.
    el.getAnimations = () => (drawn ? [{ animationName: 'boot-drop', finished: new Promise((r) => setTimeout(r, 600)) }] : []) as unknown as Animation[];
    releaseBoot();
    await wait(700);
    expect(isBooted()).toBe(false);
    await wait(200);
    expect(isBooted()).toBe(true);
  });

  it('holds the chips back until something has been drawn, and leaves them alone after that', async () => {
    vi.stubGlobal('PerformanceObserver', { supportedEntryTypes: ['paint'] });
    const drawn = vi.spyOn(performance, 'getEntriesByName').mockReturnValue([]);
    const early = await load();
    expect(early.el).toHaveAttribute('data-hold');
    await wait(FRAMES);
    expect(early.el).not.toHaveAttribute('data-hold');

    drawn.mockReturnValue([{} as PerformanceEntry]);
    const late = await load();
    expect(late.el).not.toHaveAttribute('data-hold');
    drawn.mockRestore();
    vi.unstubAllGlobals();
  });

  it('comes back for a slow load later on, never for a quick one', async () => {
    const { releaseBoot, holdBoot, isBooted, el } = await load();
    releaseBoot();
    await wait(300);
    const quick = holdBoot();
    await wait(100);
    quick();
    await wait(300);
    expect(el.hidden).toBe(true);

    const slow = holdBoot();
    await wait(250);
    expect(isBooted()).toBe(false);
    expect(el.hidden).toBe(false);
    slow();
    await wait(300);
    expect(el.hidden).toBe(true);
  });
});

describe('page openings', () => {
  it('wait for the loading screen and the data, then play once', async () => {
    const { releaseBoot, useOpening } = await load();
    const { result, rerender } = renderHook(({ ready }) => useOpening(ready, 1000)[0], { initialProps: { ready: true } });
    await wait(5000);
    expect(result.current).toBe(true);
    releaseBoot();
    await wait(FRAMES);
    await wait(900);
    expect(result.current).toBe(true);
    await wait(200);
    expect(result.current).toBeUndefined();
    rerender({ ready: false });
    rerender({ ready: true });
    expect(result.current).toBeUndefined();
  });

  it('are off under reduced motion', async () => {
    const { useOpening } = await load();
    const matchMedia = vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({ matches: query.includes('reduce') }) as MediaQueryList);
    const { result } = renderHook(() => useOpening(true)[0]);
    expect(result.current).toBeUndefined();
    matchMedia.mockRestore();
  });
});
