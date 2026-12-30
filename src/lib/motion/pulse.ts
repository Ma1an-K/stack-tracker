import { motionLevel, noteSeen } from './familiarity';

/**
 * One ring that expands off an element to confirm an action worked. Call it once
 * the action has succeeded, not on press. It runs in full the first few times and
 * briefly after that (see familiarity.ts); reduced-motion users get none.
 */
export function pulse(el: HTMLElement | null | undefined, key = 'default'): void {
  if (!el || typeof el.animate !== 'function') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const id = `pulse:${key}`;
  const full = motionLevel(id, { fullUntil: 5, floor: 'brief' }) === 'full';
  noteSeen(id);

  const gold = getComputedStyle(el).getPropertyValue('--gold').trim() || '40 58% 56%';
  el.animate(
    [
      { outlineStyle: 'solid', outlineWidth: '2px', outlineColor: `hsl(${gold} / 0.6)`, outlineOffset: '0px', scale: '1' },
      { scale: full ? '1.035' : '1.015', offset: 0.3 },
      { outlineStyle: 'solid', outlineWidth: '2px', outlineColor: `hsl(${gold} / 0)`, outlineOffset: full ? '10px' : '5px', scale: '1' },
    ],
    { duration: full ? 460 : 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  );
}
