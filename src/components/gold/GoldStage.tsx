import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { PlayerChip } from '@/components/players/PlayerChip';
import { useBooted } from '@/lib/boot';
import { CHIP_PX, GoldEngine, type Cast } from '@/lib/gold/engine';
import { currentScene, subscribeHops, subscribeScene, type Measure, type Scene } from '@/lib/gold/stage';

/** The two soft lights in the gold. The header draws the same pair, so the two read as one sheet. */
export function GoldLight() {
  return (
    <>
      <span className="gold-light gold-light-pale" />
      <span className="gold-light gold-light-amber" />
    </>
  );
}

const lightVars = ({ light }: Scene) =>
  ({
    '--pale': `${light.pale[0]}px, ${light.pale[1]}px`,
    '--amber': `${light.amber[0]}px, ${light.amber[1]}px`,
  }) as Record<string, string>;

/**
 * The gold behind the top of the page, and the chips on its edge. It lives in the scroll
 * area, so it scrolls with the page, and outside the page itself, so it carries over when
 * the page changes. `shell` gets the light positions, which the header shares.
 */
export function GoldStage({ scroller, shell }: { scroller: RefObject<HTMLElement>; shell: RefObject<HTMLElement> }) {
  const field = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const path = useRef<SVGPathElement>(null);
  const engine = useRef<GoldEngine | null>(null);
  const shown = useRef<string | null>(null);
  const touchedAt = useRef<number | null>(null);
  const booted = useBooted();
  const [cast, setCast] = useState<Cast[]>([]);

  const draw = useCallback(() => {
    const root = scroller.current;
    if (!root || !engine.current) return;
    const origin = root.getBoundingClientRect();
    const width = root.clientWidth;
    const measure: Measure = {
      width,
      box: (el) => {
        const r = el.getBoundingClientRect();
        const left = r.left - origin.left;
        const top = r.top - origin.top + root.scrollTop;
        return { left, top, right: left + r.width, bottom: top + r.height, width: r.width, height: r.height };
      },
    };
    const source = currentScene();
    const scene = source?.build(measure) ?? null;
    // Measured before the page is laid out (or in a test): wait for a real size.
    if (width === 0 || (source && !scene)) return;
    const key = scene ? source!.key : null;
    if (scene) for (const [name, value] of Object.entries(lightVars(scene))) shell.current?.style.setProperty(name, value);
    engine.current.show(scene, width, { move: key !== shown.current, originX: touchedAt.current ?? width / 2 });
    shown.current = key;
  }, [scroller, shell]);

  useLayoutEffect(() => {
    if (!field.current || !svg.current || !path.current) return;
    engine.current = new GoldEngine({ field: field.current, svg: svg.current, path: path.current, onCast: setCast });
    const deaf = subscribeHops((id) => engine.current?.hop(id));
    return () => {
      deaf();
      engine.current?.stop();
    };
  }, []);

  // Nothing moves behind the loading screen: the gold comes down once it has gone.
  useEffect(() => {
    if (!booted) return;
    let frame = 0;
    const soon = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    soon();
    const stop = subscribeScene(soon);
    const root = scroller.current;
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(soon);
    if (root) {
      resize?.observe(root);
      const content = root.querySelector('[data-page]');
      if (content) resize?.observe(content);
    }
    return () => {
      cancelAnimationFrame(frame);
      stop();
      resize?.disconnect();
    };
  }, [booted, draw, scroller]);

  // The edge ripples out from the finger.
  useEffect(() => {
    const note = (e: PointerEvent) => {
      const left = scroller.current?.getBoundingClientRect().left ?? 0;
      touchedAt.current = e.clientX - left;
    };
    window.addEventListener('pointerdown', note, { passive: true, capture: true });
    return () => window.removeEventListener('pointerdown', note, { capture: true });
  }, [scroller]);

  return (
    <>
      <div ref={field} aria-hidden="true" className="gold-stage" style={{ height: 0, visibility: 'hidden' }}>
        <div className="gold-field"><GoldLight /></div>
        <svg ref={svg} className="absolute left-0 top-0 block"><path ref={path} fill="hsl(var(--background))" /></svg>
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-[2]">
        {cast.map(({ id, player, name }) => (
          <Chip key={id} id={id} player={player} name={name} engine={engine} />
        ))}
      </div>
    </>
  );
}

function Chip({ id, player, name, engine }: Cast & { engine: RefObject<GoldEngine> }) {
  const attach = useCallback((el: HTMLSpanElement | null) => engine.current?.attach(id, el), [engine, id]);
  return (
    <span ref={attach} className="gold-chip" style={{ width: CHIP_PX, height: CHIP_PX, opacity: 0 } as CSSProperties}>
      <PlayerChip id={player} name={name} size={CHIP_PX} className="block" />
    </span>
  );
}
