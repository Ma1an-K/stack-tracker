/**
 * What the gold layer is showing. A page describes its scene (useGoldScene); the layer
 * in MainLayout (GoldStage) draws it and moves from one page's scene to the next.
 * A page with no scene is plain black.
 */
import { useSyncExternalStore } from 'react';
import type { Edge } from './shapes';

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

/** A player's chip in the scene. */
export interface ChipSpot {
  /** The player, unless `player` says so: then only a name for this chip. */
  id: string;
  /** For a player with more than one chip in the scene. */
  player?: string;
  /** Falls back to the loaded roster's name. */
  name?: string;
  x: number;
  size: number;
  /** Centre height. Left out, the chip rests on the edge. */
  y?: number;
  /** ms before it sets off. */
  delay?: number;
  /** How hard it jumps on the way, px/s. */
  hop?: number;
  /** Half the width of the dent it makes on landing. */
  give?: number;
}

export interface Scene {
  edge: Edge;
  /** The lowest the edge goes. */
  bottom: number;
  chips: ChipSpot[];
  /** Centres of the pale and the amber light. */
  light: { pale: [x: number, y: number]; amber: [x: number, y: number] };
  /** Draw the edge from left to right with this chip riding the front of it. */
  ride?: { chip: string; from: number; to: number; level: number; onMove: (progress: number) => void };
}

export interface Measure {
  width: number;
  /** An element's box, in the same px as the scene. */
  box: (el: Element) => Box;
}

export interface SceneSource {
  /** A new key moves the edge; the same key only keeps it lined up with the page. */
  key: string;
  build: (measure: Measure) => Scene | null;
}

/** Long enough for the next page to mount, so going between two gold pages never blinks to black. */
const HANDOVER_MS = 60;

let source: SceneSource | null = null;
let leaving: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const announce = () => listeners.forEach((l) => l());

export function showScene(next: SceneSource): void {
  clearTimeout(leaving);
  source = next;
  announce();
}

export function leaveScene(): void {
  clearTimeout(leaving);
  leaving = setTimeout(() => {
    source = null;
    announce();
  }, HANDOVER_MS);
}

export const currentScene = () => source;

export const subscribeScene = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

const hopListeners = new Set<(id: string) => void>();
/** Makes a chip jump where it stands: something just happened to its player. */
export const hopChip = (id: string): void => hopListeners.forEach((l) => l(id));
export const subscribeHops = (listener: (id: string) => void) => {
  hopListeners.add(listener);
  return () => void hopListeners.delete(listener);
};

/** True while the page on screen has gold at the top. */
export const useGoldOn = () => useSyncExternalStore(subscribeScene, () => source !== null, () => false);
