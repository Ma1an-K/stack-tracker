import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { useBooted } from '@/lib/boot';

interface CountUpProps {
  value: number;
  format: (value: number) => string;
  /** Count from here on mount. Without it the first render just shows the value. */
  from?: number;
  delay?: number;
  duration?: number;
}

/** Money that travels to its new amount instead of jumping, so a change is seen. */
export function CountUp({ value, format, from, delay = 0, duration = 450 }: CountUpProps) {
  const still = usePrefersReducedMotion();
  const booted = useBooted();
  const [shown, setShown] = useState(still ? value : from ?? value);
  const current = useRef(shown);

  useEffect(() => {
    const start = current.current;
    if (start === value) return;
    if (still || duration <= 0 || typeof requestAnimationFrame !== 'function') {
      current.current = value;
      setShown(value);
      return;
    }
    if (!booted) return;
    let frame = 0;
    let t0: number | null = null;
    const tick = (now: number) => {
      t0 ??= now + delay;
      const t = Math.min(1, Math.max(0, (now - t0) / duration));
      const next = t === 1 ? value : start + (value - start) * (1 - Math.pow(1 - t, 4));
      current.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, still, booted, delay, duration]);

  // While it travels, show whole units; cents would only flicker.
  return <>{format(shown === value ? value : Math.round(shown))}</>;
}
