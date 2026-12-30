import { useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * Slides every [data-flip] element inside `ref` from where it was to where it is when
 * `trigger` changes. Matching is by id, so an element may move between parents.
 */
export function useFlip(ref: RefObject<HTMLElement>, trigger: unknown): void {
  const last = useRef<{ trigger: unknown; at: Map<string, { x: number; y: number }> } | null>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const origin = root.getBoundingClientRect();
    const at = new Map<string, { x: number; y: number }>();
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    root.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
      const r = el.getBoundingClientRect();
      const id = el.dataset.flip!;
      const to = { x: r.left - origin.left, y: r.top - origin.top };
      at.set(id, to);
      if (still || !last.current || last.current.trigger === trigger || typeof el.animate !== 'function') return;
      const was = last.current.at.get(id);
      if (!was) {
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
      } else if (was.x !== to.x || was.y !== to.y) {
        el.animate(
          [{ transform: `translate(${was.x - to.x}px, ${was.y - to.y}px)` }, { transform: 'none' }],
          { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        );
      }
    });
    last.current = { trigger, at };
  });
}
