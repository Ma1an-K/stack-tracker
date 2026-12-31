import { useRef } from 'react';
import { useGoldScene } from '@/hooks/useGoldScene';
import { sheet } from '@/lib/gold/shapes';

/** Ends the gold here, with nothing standing on it. */
export function GoldLedge({ scene, className }: { scene: string; className?: string }) {
  const ledge = useRef<HTMLDivElement>(null);
  useGoldScene(
    scene,
    (m) => {
      if (!ledge.current) return null;
      const { bottom } = m.box(ledge.current);
      return { edge: sheet(m.width, bottom), bottom, chips: [], light: { pale: [m.width / 2, 40], amber: [m.width + 30, bottom + 140] } };
    },
    [],
  );
  return <div ref={ledge} aria-hidden="true" className={className} />;
}
