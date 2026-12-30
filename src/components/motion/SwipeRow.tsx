import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { rubberBand } from '@/lib/motion/rubberBand';
import { cn } from '@/lib/utils';

interface SwipeRowProps {
  children: ReactNode;
  /** Label on the action revealed by swiping left. */
  actionLabel: string;
  onAction: () => void;
  disabled?: boolean;
  /** Classes for the row itself (the part that slides). */
  className?: string;
}

const ACTION_W = 88;
const SLOP = 8;
const SPRING = '260ms cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * A list row you can swipe left to reveal one action. The row lifts while it is
 * held, follows the finger, and rubber-bands past either end. Swiping is only a
 * shortcut: keep a visible button for the same action inside the row, because a
 * swipe can't be discovered, and can't be done by keyboard or switch users.
 */
export function SwipeRow({ children, actionLabel, onAction, disabled = false, className }: SwipeRowProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const actionRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ x: number; y: number; t: number; from: number; active: boolean } | null>(null);
  const offset = useRef(0);
  const dragged = useRef(false);
  const [open, setOpen] = useState(false);

  const place = (x: number, animate: boolean) => {
    offset.current = x;
    const row = rowRef.current;
    const action = actionRef.current;
    if (!row || !action) return;
    row.style.transition = animate ? `transform ${SPRING}, scale 160ms ease, box-shadow 160ms ease` : 'scale 160ms ease, box-shadow 160ms ease';
    row.style.transform = x ? `translateX(${x}px)` : '';
    action.style.transition = animate ? `width ${SPRING}` : 'none';
    action.style.width = `${Math.max(0, -x)}px`;
  };

  const settle = (toOpen: boolean) => {
    place(toOpen ? -ACTION_W : 0, true);
    setOpen(toOpen);
  };

  // A tap or a scroll anywhere else puts an open row back.
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e.target instanceof Node && wrapRef.current?.contains(e.target)) return;
      place(0, true);
      setOpen(false);
    };
    document.addEventListener('pointerdown', close, true);
    return () => document.removeEventListener('pointerdown', close, true);
  }, [open]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragged.current = false;
    if (disabled || e.pointerType === 'mouse') return;
    drag.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, from: offset.current, active: false };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.active) {
      if (Math.abs(dy) > SLOP && Math.abs(dy) > Math.abs(dx)) {
        drag.current = null;
        return;
      }
      if (Math.abs(dx) < SLOP) return;
      d.active = true;
      dragged.current = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      e.currentTarget.setAttribute('data-lifted', '');
    }
    const raw = d.from + dx;
    const width = e.currentTarget.offsetWidth || 320;
    const x = raw > 0 ? rubberBand(raw, width / 3) : raw < -ACTION_W ? -ACTION_W - rubberBand(-ACTION_W - raw, width / 3) : raw;
    place(x, false);
  };

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    e.currentTarget.removeAttribute('data-lifted');
    if (!d || !d.active) return;
    // A flick counts once the finger has really travelled; a twitch doesn't.
    const travel = e.clientX - d.x;
    const velocity = Math.abs(travel) > 24 ? travel / Math.max(1, e.timeStamp - d.t) : 0;
    settle(velocity < -0.4 || (velocity <= 0.4 && offset.current < -ACTION_W / 2));
  };

  return (
    <div ref={wrapRef} className="swipe-row">
      <button
        ref={actionRef}
        type="button"
        tabIndex={open ? 0 : -1}
        aria-hidden={!open}
        className="swipe-row-action"
        onClick={() => {
          place(0, false);
          setOpen(false);
          onAction();
        }}
      >
        <span style={{ width: ACTION_W }}>{actionLabel}</span>
      </button>
      <div
        ref={rowRef}
        className={cn('swipe-row-fg', className)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={(e) => {
          // The tap that ends a swipe isn't a tap on what's under the finger.
          if (!dragged.current) return;
          dragged.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        {children}
      </div>
    </div>
  );
}
