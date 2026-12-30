import { useSyncExternalStore } from 'react';

/**
 * The chips, in the order they are dealt. `rim` stands in until the artwork has loaded.
 * The first twelve are twelve different hues: the two-colour chips, then the single colours
 * furthest from them. The last six share a hue with a two-colour chip, for bigger groups.
 */
export const CLAYS = [
  { name: 'ruby-rose-gold', rim: '#ce183b' },
  { name: 'sapphire-gold', rim: '#0269d2' },
  { name: 'emerald-gold', rim: '#06a64e' },
  { name: 'amethyst-gold', rim: '#8a42aa' },
  { name: 'diamond-sapphire', rim: '#91949c' },
  { name: 'aquamarine-platinum', rim: '#4f97a6' },
  { name: 'amber-orange', rim: '#d25604' },
  { name: 'rose-quartz-pink', rim: '#c47a8c' },
  { name: 'citrine-gold', rim: '#caa404' },
  { name: 'black-diamond-graphite', rim: '#5d5f6b' },
  { name: 'peridot-lime', rim: '#8db80f' },
  { name: 'tanzanite-indigo', rim: '#4f2cc7' },
  { name: 'ruby-red', rim: '#c72836' },
  { name: 'emerald-green', rim: '#21a648' },
  { name: 'diamond-silver', rim: '#9ca4b4' },
  { name: 'amethyst-purple', rim: '#9b3bc3' },
  { name: 'aquamarine-teal', rim: '#0fb3b2' },
  { name: 'sapphire-blue', rim: '#1c4dd2' },
] as const;

export type Clay = (typeof CLAYS)[number];
export type ClayName = Clay['name'];

interface Entry { name: string; clay: number; homegame?: string }
interface RosterPlayer { id: string; name: string; created_at?: string; homegame_id?: string; chip?: string | null }

const roster = new Map<string, Entry>();
const listeners = new Set<() => void>();
let version = 0;

/**
 * Deals colours in the order players joined the Homegame, so nobody shares one until
 * there are more than eighteen, and a new player never changes anyone else's. A chip the
 * Player picked wins, and changes nobody else's either: two Players may share one.
 */
export function registerRoster(players: RosterPlayer[]): void {
  const inOrder = [...players].sort(
    (a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? '') || a.id.localeCompare(b.id),
  );
  deal(inOrder.map((p, i) => {
    const picked = CLAYS.findIndex((c) => c.name === p.chip);
    return { ...p, clay: picked < 0 ? i % CLAYS.length : picked };
  }));
}

/**
 * A One-off game has no join dates and its Players come and go, so whoever already has a
 * colour keeps it and a new Player takes the first one nobody at this game is using.
 */
export function registerSeats(players: RosterPlayer[]): void {
  const taken = new Set(players.map((p) => roster.get(p.id)?.clay));
  deal(players.map((p, i) => {
    const kept = roster.get(p.id)?.clay;
    if (kept !== undefined) return { ...p, clay: kept };
    const free = CLAYS.findIndex((_, c) => !taken.has(c));
    const clay = free < 0 ? i % CLAYS.length : free;
    taken.add(clay);
    return { ...p, clay };
  }));
}

function deal(players: (RosterPlayer & { clay: number })[]): void {
  let changed = false;
  for (const { id, name, clay, homegame_id: homegame } of players) {
    const known = roster.get(id);
    if (known?.name === name && known.clay === clay && known.homegame === homegame) continue;
    roster.set(id, { name, clay, homegame });
    changed = true;
  }
  if (changed) announce();
}

function announce(): void {
  version++;
  listeners.forEach((l) => l());
}

/** A pick that has just been saved: every chip on screen follows at once. */
export function setChip(id: string, chip: ClayName): void {
  const known = roster.get(id);
  if (!known) return;
  roster.set(id, { ...known, clay: CLAYS.findIndex((c) => c.name === chip) });
  announce();
}

/** Who else in this Player's Homegame has each chip. */
export function chipHolders(id: string): Map<ClayName, string[]> {
  const homegame = roster.get(id)?.homegame;
  const holders = new Map<ClayName, string[]>();
  if (!homegame) return holders;
  for (const [other, entry] of roster) {
    if (other === id || entry.homegame !== homegame) continue;
    const { name } = CLAYS[entry.clay];
    holders.set(name, [...(holders.get(name) ?? []), entry.name]);
  }
  return holders;
}

function hash(text: string): number {
  let h = 7;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** Not on a loaded roster yet: a colour from the id, which is at least stable. */
export function chipOf(id: string, name?: string): { name: string; clay: Clay } {
  const known = roster.get(id);
  return { name: name ?? known?.name ?? '?', clay: CLAYS[known?.clay ?? hash(id) % CLAYS.length] };
}

export function useRosterVersion(): number {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => version,
    () => version,
  );
}

/** "Maya" is MA, "Tom Reed" is TR: two letters tell Sam from Sid. Capitals, so "Al" can't read as "AI". */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length > 1) return ([...words[0]][0] + [...words[words.length - 1]][0]).toUpperCase();
  const [a, b = ''] = [...words[0]];
  return (a + b).toUpperCase();
}
