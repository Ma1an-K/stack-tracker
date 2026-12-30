/**
 * The loading screen. Its markup and CSS live in index.html (#boot), so it is on
 * screen before any JavaScript. Screens that are still waiting hold it up; once
 * nothing holds it and the chips have landed, it fades and the page plays its opening.
 */
import { useSyncExternalStore } from 'react';

const FADE_MS = 240;
/** Coming back up later (signing in) waits this long, so a quick load never flashes it. */
const RAISE_AFTER_MS = 200;
/** The chips land in 640ms. Never wait on them for longer than this. */
const LAND_CAP_MS = 900;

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
    setTimeout(resolve, LAND_CAP_MS);
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });

async function chipsLanded(boot: HTMLElement) {
  // Safari can have the app ready before it first draws the page. Until then the chips
  // have no animations to wait for, and the loading screen would go without being seen.
  await painted();
  const drops = (boot.getAnimations?.({ subtree: true }) ?? []).filter((a) => (a as CSSAnimation).animationName === 'boot-drop');
  await Promise.race([
    Promise.allSettled(drops.map((a) => a.finished)),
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
