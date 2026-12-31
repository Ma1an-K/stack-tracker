import { useEffect, useState, type CSSProperties } from 'react';
import { useBooted } from '@/lib/boot';
import { formatHeadline } from '@/lib/gold/money';
import { cn } from '@/lib/utils';

const DIGITS = [...'0123456789'];
/** Inter Bold's own widths, in em, until they are measured. */
const FALLBACK = [0.65, 0.44, 0.61, 0.63, 0.66, 0.61, 0.63, 0.57, 0.63, 0.63];
/** How much closer than normal the figures sit, in em. */
const TIGHTEN = 0.035;

let measured: Promise<number[]> | null = null;
/** How wide each digit really is, so a 1 takes less room than an 8. */
function digitWidths(): Promise<number[]> {
  measured ??= (async () => {
    if (typeof document === 'undefined' || !('fonts' in document)) return FALLBACK;
    await document.fonts.load('700 100px Inter', '$0123456789').catch(() => undefined);
    const pen = document.createElement('canvas').getContext('2d');
    if (!pen) return FALLBACK;
    pen.font = "700 100px Inter, system-ui, sans-serif";
    return DIGITS.map((d) => pen.measureText(d).width / 100);
  })();
  return measured;
}

interface BigMoneyProps {
  value: number;
  currency?: string;
  /** Show + or -. */
  signed?: boolean;
  /** Roll up from zero when it first appears. */
  fromZero?: boolean;
  /** Hold at zero: something else is about to set it going. */
  waiting?: boolean;
  /** For a figure that is being dragged. */
  quick?: boolean;
  className?: string;
}

/** Money as digits that roll to their new place, like a counter. */
export function BigMoney({ value, currency, signed, fromZero, waiting, quick, className }: BigMoneyProps) {
  const booted = useBooted();
  const [widths, setWidths] = useState(FALLBACK);
  const [started, setStarted] = useState(!fromZero);

  useEffect(() => {
    let live = true;
    void digitWidths().then((w) => live && setWidths(w));
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (!booted || started) return;
    const frame = requestAnimationFrame(() => setStarted(true));
    return () => cancelAnimationFrame(frame);
  }, [booted, started]);

  const text = formatHeadline(value, currency, signed);
  const marks = [...text];
  return (
    <span className={cn('big-money', className)} style={{ '--marks': marks.length, '--roll': quick ? '220ms' : '750ms' } as CSSProperties}>
      <span className="sr-only">{text}</span>
      {marks.map((mark, i) => {
        // Counted from the right, so the units stay the units when the figure grows.
        const key = marks.length - i;
        const digit = DIGITS.indexOf(mark);
        if (digit < 0) return <span key={`${key}${mark}`} aria-hidden="true">{mark}</span>;
        const at = started && !waiting ? digit : 0;
        return (
          <span key={key} aria-hidden="true" className="big-money-digit" style={{ width: `${(widths[at] - TIGHTEN).toFixed(3)}em` }}>
            <span style={{ transform: `translateY(${-at}em)` }}>
              {DIGITS.map((d) => <i key={d}>{d}</i>)}
            </span>
          </span>
        );
      })}
    </span>
  );
}
