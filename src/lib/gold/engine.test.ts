import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { GoldEngine, type Cast } from './engine';
import { sheet } from './shapes';
import type { ChipSpot, Scene } from './stage';

const WIDTH = 390;
const scene = (bottom: number, chips: ChipSpot[] = [], more: Partial<Scene> = {}): Scene => ({
  edge: sheet(WIDTH, bottom), bottom, chips, light: { pale: [0, 0], amber: [0, 0] }, ...more,
});
const chip = (id: string, x: number): ChipSpot => ({ id, x, size: 40 });

let frames: ((now: number) => void)[] = [];
let now = 0;
/** Plays frames until the engine asks for no more. */
const play = (ms = 6000) => {
  const end = now + ms;
  while (frames.length > 0 && now < end) {
    now += 16;
    const due = frames;
    frames = [];
    due.forEach((f) => f(now));
  }
};

let cast: Cast[] = [];
let path: SVGPathElement;
let field: HTMLElement;
let engine: GoldEngine;
const heightAt = (x: number) => Number(path.getAttribute('d')!.split(/[ML]/)[x + 1].split(' ')[1]);
const place = (el: HTMLElement) => el.style.transform.match(/translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/)!.slice(1).map((n) => Number(n) + 48);

beforeEach(() => {
  frames = [];
  now = 1000;
  vi.stubGlobal('requestAnimationFrame', (f: (now: number) => void) => frames.push(f));
  vi.stubGlobal('cancelAnimationFrame', () => { frames = []; });
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  field = document.createElement('div');
  path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  engine = new GoldEngine({ field, path, svg: document.createElementNS('http://www.w3.org/2000/svg', 'svg'), onCast: (c) => { cast = c; } });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const seat = (id: string) => {
  const el = document.createElement('span');
  engine.attach(id, el);
  return el;
};

it('brings the gold down to the scene, then stops asking for frames', () => {
  engine.show(scene(300), WIDTH, { move: true, originX: 195 });
  play();
  expect(heightAt(195)).toBe(300);
  expect(field.style.visibility).toBe('visible');
  expect(frames).toHaveLength(0);
});

it('takes the gold away on a page without any', () => {
  engine.show(scene(300, [chip('a', 60)]), WIDTH, { move: true, originX: 195 });
  play();
  engine.show(null, WIDTH, { move: true, originX: 195 });
  play();
  expect(field.style.visibility).toBe('hidden');
  expect(cast).toEqual([]);
});

it('lands a chip on the edge, at its place', () => {
  engine.show(scene(300, [chip('a', 100)]), WIDTH, { move: true, originX: 195 });
  const el = seat('a');
  play();
  const [x, y] = place(el);
  expect(x).toBeCloseTo(100, 0);
  expect(y).toBeCloseTo(280, 0);
  expect(el.style.opacity).toBe('1');
});

it('carries a chip that is in both scenes over, and lets the others go', () => {
  engine.show(scene(300, [chip('a', 60), chip('b', 120)]), WIDTH, { move: true, originX: 195 });
  const el = seat('a');
  play();
  engine.show(scene(200, [chip('a', 300)]), WIDTH, { move: true, originX: 195 });
  play();
  expect(cast.map((c) => c.id)).toEqual(['a']);
  expect(place(el)[0]).toBeCloseTo(300, 0);
});

it('follows the page straight away when only the layout moved', () => {
  engine.show(scene(300), WIDTH, { move: true, originX: 195 });
  play();
  engine.show(scene(340), WIDTH, { move: false, originX: 195 });
  play(32);
  expect(heightAt(195)).toBe(340);
});

it('rides a chip along the line from start to end', () => {
  const seen: number[] = [];
  const ride = { chip: 'me', from: 20, to: 340, level: 260, onMove: (p: number) => seen.push(p) };
  engine.show(scene(300, [chip('me', 340)], { ride }), WIDTH, { move: true, originX: 0 });
  const el = seat('me');
  play();
  expect(seen[0]).toBe(0);
  expect(seen[seen.length - 1]).toBe(1);
  expect(place(el)[0]).toBeCloseTo(340, 0);
  expect(frames).toHaveLength(0);
});

it('brings a chip back that left and returned before the page redrew', () => {
  engine.show(scene(300, [chip('a', 100)]), WIDTH, { move: true, originX: 195 });
  const el = seat('a');
  play();
  engine.show(scene(200), WIDTH, { move: true, originX: 195 });
  play();
  // React keeps the same element when the chip is gone and back in one go, so nothing is attached again.
  engine.show(scene(300, [chip('a', 200)]), WIDTH, { move: true, originX: 195 });
  play();
  expect(el.style.opacity).toBe('1');
  expect(place(el)[0]).toBeCloseTo(200, 0);
});

it('jumps a chip where it stands, and lands it back on the edge', () => {
  const el = seat('a');
  engine.show(scene(300, [chip('a', 60)]), WIDTH, { move: true, originX: 195 });
  play();
  const [x, y] = place(el);
  engine.hop('a');
  play(160);
  expect(place(el)[1]).toBeLessThan(y - 10);
  play();
  expect(place(el)[0]).toBeCloseTo(x, 0);
  expect(place(el)[1]).toBeCloseTo(y, 0);
});

it('says which player a second chip belongs to', () => {
  engine.show(scene(300, [chip('a', 60), { ...chip('a@night-2', 120), player: 'a' }]), WIDTH, { move: true, originX: 195 });
  expect(cast.map((c) => [c.id, c.player])).toEqual([['a', 'a'], ['a@night-2', 'a']]);
});
