/**
 * The loading screen. Its markup and CSS live in index.html (#boot), so it is on
 * screen before any JavaScript. Screens that are still waiting hold it up; once
 * nothing holds it and the chips have landed, it fades and the page plays its opening.
 */
import { useSyncExternalStore } from 'react';

const FADE_MS = 240;
/** Coming back up later (signing in) waits this long, so a quick load never flashes it. */
const RAISE_AFTER_MS = 200;
/** Never wait longer than this for the first frame. */
const PAINT_CAP_MS = 900;
/** The chips land within 1.5s (index.html). Never wait on them for longer than this. */
const LAND_CAP_MS = 2500;
/** A beat to see the finished stack. */
const REST_MS = 200;

const element = () => (typeof document === 'undefined' ? null : document.getElementById('boot'));

let up = !!element();
let holds = 0;
const listeners = new Set<() => void>();

function setUp(next: boolean) {
  up = next;
  listeners.forEach((l) => l());
}

/** Resolves once a frame has been drawn; the timer covers a tab in the background, which draws none. */
const painted = () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, PAINT_CAP_MS);
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });

/**
 * On a phone this code often runs, and blocks drawing, before the first chip has been
 * drawn, while the chips' animation clock keeps going. Hold them back until frames are
 * being drawn, so they are seen from the start. Chips already on screen are left alone.
 */
async function startChips() {
  const boot = element();
  const canTell = typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes('paint');
  if (!boot || !canTell || performance.getEntriesByName('first-contentful-paint').length > 0) return;
  boot.dataset.hold = '';
  await painted();
  delete boot.dataset.hold;
}
const chipsStarted = startChips();

async function chipsLanded(boot: HTMLElement) {
  await chipsStarted;
  // Until a frame has been drawn the chips have no animations to wait for.
  await painted();
  const drops = (boot.getAnimations?.({ subtree: true }) ?? []).filter((a) => (a as CSSAnimation).animationName === 'boot-drop');
  if (drops.length === 0) return;
  await Promise.race([
    Promise.allSettled(drops.map((a) => a.finished)).then(() => new Promise((resolve) => setTimeout(resolve, REST_MS))),
    new Promise((resolve) => setTimeout(resolve, LAND_CAP_MS)),
  ]);
}

/** Take the loading screen down unless something still holds it. */
export function releaseBoot() {
  // A tick later: one screen letting go and the next taking hold happen in the same commit.
  setTimeout(async () => {
    const boot = element();
    if (!boot || !up || holds > 0) return;
    await chipsLanded(boot);
    if (!up || holds > 0) return;
    boot.dataset.leaving = '';
    setUp(false);
    setTimeout(() => {
      if (!up) boot.hidden = true;
    }, FADE_MS);
  });
}

/** Keep the loading screen up until the returned function is called. */
export function holdBoot(): () => void {
  holds += 1;
  const raise = up
    ? undefined
    : setTimeout(() => {
        const boot = element();
        if (!boot || up) return;
        delete boot.dataset.leaving;
        // The app is already on screen, so the chips can drop straight away.
        boot.style.setProperty('--wait', '0ms');
        boot.hidden = false;
        setUp(true);
      }, RAISE_AFTER_MS);
  return () => {
    clearTimeout(raise);
    holds -= 1;
    releaseBoot();
  };
}

export const isBooted = () => !up;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** False while the loading screen covers the page. */
export const useBooted = () => useSyncExternalStore(subscribe, isBooted, () => true);
