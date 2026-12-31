/**
 * Moves the gold's edge and the chips on it. Works straight on the DOM, one frame at a
 * time, and stops asking for frames as soon as everything is still.
 */
import { restOn, settle, type Edge } from './shapes';
import type { ChipSpot, Scene } from './stage';

/** The chips are drawn at this size and scaled to the one they need. */
export const CHIP_PX = 96;
/** Where the edge goes on a page with no gold: just out of sight. */
const AWAY = -40;
const MOVE_MS = 900;
const LEVEL_MS = 380;
const RIDE_MS = 1150;
const GRAVITY = 3400;

interface Actor {
  id: string;
  x: number; y: number; vx: number; vy: number;
  size: number; vSize: number;
  shown: number;
  spot: ChipSpot | null;
  /** The next place to be, and when to leave for it. */
  next: { spot: ChipSpot | null; at: number } | null;
  airborne: boolean;
  riding: boolean;
}

interface Dent { x: number; half: number; depth: number; at: number }

export interface Cast { id: string; player: string; name?: string }

interface Parts {
  field: HTMLElement;
  svg: SVGSVGElement;
  path: SVGPathElement;
  onCast: (cast: Cast[]) => void;
}

export class GoldEngine {
  private width = 0;
  private step = 1;
  private now0 = new Float32Array(0);
  private from = new Float32Array(0);
  private to = new Float32Array(0);
  private wait = new Float32Array(0);
  private drawn = new Float32Array(0);
  private startedAt = 0;
  private moveMs = MOVE_MS;
  private lastWait = 0;
  private scene: Scene | null = null;
  private away = true;
  private ride: { at: number; begun: boolean } | null = null;
  private dents: Dent[] = [];
  private actors = new Map<string, Actor>();
  /** The drawn chips. Kept apart from the actors: a chip can leave and be back before React redraws. */
  private drawnChips = new Map<string, HTMLElement>();
  private people = new Map<string, Omit<Cast, 'id'>>();
  private frameId = 0;
  private lastFrame = 0;

  constructor(private parts: Parts) {}

  /** `move` springs to the scene from `originX`; otherwise only line up with the page. */
  show(scene: Scene | null, width: number, { move, originX }: { move: boolean; originX: number }): void {
    const now = performance.now();
    const resized = width !== this.width;
    if (resized) this.resize(width);
    this.scene = scene;
    const edge: Edge = scene ? scene.edge : () => AWAY;

    if (move) {
      this.from.set(this.now0);
      if (scene?.ride) {
        const { level } = scene.ride;
        this.aim(() => level, now, LEVEL_MS, (x) => Math.abs(x - originX) * 0.15);
        this.ride = { at: now + LEVEL_MS, begun: false };
      } else {
        this.ride = null;
        // The ripple crosses any width in about the same time.
        // Coming from or going to nothing, a full ripple would be a spike: keep it nearly level.
        const pace = (this.away || !scene ? 50 : 214) / Math.max(390, width);
        this.aim(edge, now, MOVE_MS, (x) => Math.abs(x - originX) * pace);
      }
      this.away = !scene;
      this.recast(scene, now);
    } else {
      if (!this.ride || this.ride.begun) for (let i = 0; i < this.to.length; i++) this.to[i] = edge(i * this.step);
      if (resized) this.from.set(this.to);
      this.realign(scene, now);
    }
    this.wake();
  }

  attach(id: string, el: HTMLElement | null): void {
    if (!el) {
      this.drawnChips.delete(id);
      return;
    }
    this.drawnChips.set(id, el);
    this.wake();
  }

  /** Jumps a chip that is standing on the edge. */
  hop(id: string): void {
    const actor = this.actors.get(id);
    if (!actor?.spot || actor.riding || actor.spot.y !== undefined) return;
    actor.vy = -640;
    actor.airborne = true;
    this.wake();
  }

  stop(): void {
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
  }

  private resize(width: number): void {
    this.width = width;
    this.step = width > 600 ? 2 : 1;
    const n = Math.ceil(width / this.step) + 1;
    const first = this.now0.length === 0;
    const old = this.now0;
    const make = () => new Float32Array(n);
    this.now0 = make();
    for (let i = 0; i < n; i++) this.now0[i] = first ? AWAY : old[Math.min(old.length - 1, i)];
    this.from = make(); this.to = make(); this.wait = make(); this.drawn = make();
    this.from.set(this.now0);
    this.to.set(this.now0);
    this.drawn.set(this.now0);
  }

  private aim(edge: Edge, now: number, ms: number, wait: (x: number) => number): void {
    this.lastWait = 0;
    for (let i = 0; i < this.to.length; i++) {
      const x = i * this.step;
      this.to[i] = edge(x);
      this.wait[i] = wait(x);
      this.lastWait = Math.max(this.lastWait, this.wait[i]);
    }
    this.startedAt = now;
    this.moveMs = ms;
  }

  /** Until the ride starts, its chip waits where the line begins. */
  private spotsOf(scene: Scene | null): ChipSpot[] {
    const plan = this.ride ? scene?.ride : undefined;
    return (scene?.chips ?? []).map((s) => (plan && s.id === plan.chip ? { ...s, x: plan.from } : s));
  }

  private recast(scene: Scene | null, now: number): void {
    const spots = this.spotsOf(scene);
    for (const spot of spots) {
      this.people.set(spot.id, { player: spot.player ?? spot.id, name: spot.name });
      const actor = this.actors.get(spot.id);
      const at = now + (spot.delay ?? 0);
      if (actor && actor.shown > 0.05) {
        actor.next = { spot, at };
        actor.riding = false;
      } else {
        // New to the scene: it drops in from above, over its place.
        this.actors.set(spot.id, {
          id: spot.id, x: spot.x, y: -spot.size, vx: 0, vy: 0, size: spot.size, vSize: 0,
          shown: 0, spot: null, next: { spot, at }, airborne: true, riding: false,
        });
      }
    }
    for (const actor of this.actors.values()) {
      if (!spots.some((s) => s.id === actor.id)) actor.next = { spot: null, at: now };
    }
    this.announceCast();
  }

  /** The page moved or changed size: chips that are at rest go with it, the others change course. */
  private realign(scene: Scene | null, now: number): void {
    let changed = false;
    const spots = this.spotsOf(scene);
    for (const spot of spots) {
      this.people.set(spot.id, { player: spot.player ?? spot.id, name: spot.name });
      const actor = this.actors.get(spot.id);
      if (!actor) {
        this.actors.set(spot.id, {
          id: spot.id, x: spot.x, y: -spot.size, vx: 0, vy: 0, size: spot.size, vSize: 0,
          shown: 0, spot: null, next: { spot, at: now }, airborne: true, riding: false,
        });
        changed = true;
      } else if (actor.next?.spot) {
        actor.next.spot = spot;
      } else if (actor.spot) {
        actor.spot = spot;
      } else {
        actor.next = { spot, at: now };
      }
    }
    for (const actor of this.actors.values()) {
      if (!spots.some((s) => s.id === actor.id) && (actor.spot || actor.next?.spot)) actor.next = { spot: null, at: now };
    }
    if (changed) this.announceCast();
  }

  private announceCast(): void {
    this.parts.onCast([...this.actors.keys()].map((id) => ({ player: id, ...this.people.get(id), id })));
  }

  private wake(): void {
    if (this.frameId) return;
    this.lastFrame = performance.now();
    this.frameId = requestAnimationFrame(this.frame);
  }

  private edgeAt = (x: number): number => {
    const i = Math.max(0, Math.min(this.drawn.length - 1, Math.round(x / this.step)));
    return this.drawn[i];
  };

  private frame = (now: number): void => {
    const dt = Math.min(0.034, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;

    const riding = this.moveRide(now);
    const edgeMoving = this.moveEdge(now);
    let chipsMoving = false;
    let gone = false;
    for (const actor of this.actors.values()) {
      if (this.moveChip(actor, now, dt)) chipsMoving = true;
      if (!actor.spot && !actor.next && actor.shown < 0.02) {
        this.actors.delete(actor.id);
        gone = true;
      }
    }
    if (gone) this.announceCast();
    this.frameId = riding || edgeMoving || chipsMoving ? requestAnimationFrame(this.frame) : 0;
  };

  private moveRide(now: number): boolean {
    const plan = this.scene?.ride;
    if (!this.ride || !plan || !this.scene) return false;
    const rider = this.actors.get(plan.chip);
    if (now < this.ride.at) return true;
    if (!this.ride.begun) {
      this.ride.begun = true;
      this.from.set(this.now0);
      const pace = RIDE_MS / Math.max(1, plan.to - plan.from);
      this.aim(this.scene.edge, now, 420, (x) => Math.max(0, Math.min(plan.to, x) - plan.from) * pace);
    }
    const progress = Math.min(1, Math.max(0, (now - this.ride.at - 90) / RIDE_MS));
    if (rider) {
      rider.riding = progress < 1;
      rider.x = plan.from + (plan.to - plan.from) * progress;
      rider.vx = 0;
    }
    plan.onMove(progress);
    if (progress < 1) return true;
    this.ride = null;
    if (rider?.spot) {
      rider.spot = { ...rider.spot, x: plan.to };
      rider.airborne = true;
      rider.vy = -300;
    }
    return true;
  }

  private moveEdge(now: number): boolean {
    const n = this.to.length;
    this.dents = this.dents.filter((d) => now - d.at < 900);
    let lowest = 0;
    let d = '';
    for (let i = 0; i < n; i++) {
      this.now0[i] = this.from[i] + (this.to[i] - this.from[i]) * settle((now - this.startedAt - this.wait[i]) / this.moveMs);
      const x = i * this.step;
      let y = this.now0[i];
      for (const dent of this.dents) {
        const s = (now - dent.at) / 1000;
        const q = (x - dent.x) / dent.half;
        y += dent.depth * Math.exp(-5.5 * s) * Math.sin(17 * s + 0.5) * Math.exp(-q * q);
      }
      this.drawn[i] = y;
      if (y > lowest) lowest = y;
      d += `${i ? 'L' : 'M'}${x} ${y.toFixed(1)}`;
    }
    const height = Math.ceil(lowest) + 2;
    this.parts.field.style.height = `${height}px`;
    this.parts.field.style.visibility = lowest <= 0 ? 'hidden' : 'visible';
    this.parts.svg.setAttribute('width', String(this.width));
    this.parts.svg.setAttribute('height', String(height));
    this.parts.path.setAttribute('d', `${d}V${height + 2}H0Z`);
    return this.dents.length > 0 || now - this.startedAt < this.moveMs + this.lastWait;
  }

  /** Returns whether it is still moving. */
  private moveChip(a: Actor, now: number, dt: number): boolean {
    if (a.next && now >= a.next.at) {
      const { spot } = a.next;
      a.next = null;
      if (spot && a.spot && spot.hop) a.vy = -spot.hop;
      a.airborne = true;
      a.spot = spot;
    }
    const spot = a.spot;
    const wanted = spot ? 1 : 0;
    a.shown += (wanted - a.shown) * Math.min(1, dt * (spot ? 24 : 12));

    if (spot) {
      for (let i = 0; i < 2; i++) {
        const h = dt / 2;
        if (!a.riding) {
          a.vx += ((spot.x - a.x) * 95 - a.vx * 15) * h;
          a.x += a.vx * h;
        }
        a.vSize += ((spot.size - a.size) * 130 - a.vSize * 17) * h;
        a.size += a.vSize * h;
        if (spot.y !== undefined) {
          a.vy += ((spot.y - a.y) * 110 - a.vy * 15) * h;
          a.y += a.vy * h;
          continue;
        }
        const ground = restOn(this.edgeAt, a.x, a.size / 2);
        if (a.riding) {
          a.y += (ground - a.y) * Math.min(1, h * 40);
          a.vy = 0;
        } else if (a.airborne) {
          a.vy += GRAVITY * h;
          a.y += a.vy * h;
          if (a.y >= ground) {
            a.y = ground;
            if (a.vy > 130) {
              this.dents.push({ x: a.x, half: spot.give ?? a.size * 0.6, depth: Math.min(9, a.vy / 120), at: now });
              a.vy *= -0.32;
            } else {
              a.vy = 0;
              a.airborne = false;
            }
          }
        } else if (ground > a.y + 3) {
          a.airborne = true;
        } else {
          a.y = ground;
        }
      }
    }

    // It rolls: one turn per circumference still to go.
    const turn = spot && spot.y === undefined ? (a.x - spot.x) / (a.size / 2) : 0;
    const el = this.drawnChips.get(a.id);
    if (el) {
      el.style.opacity = a.shown > 0.99 ? '1' : a.shown.toFixed(2);
      el.style.transform = `translate(${(a.x - CHIP_PX / 2).toFixed(2)}px,${(a.y - CHIP_PX / 2).toFixed(2)}px) rotate(${turn.toFixed(3)}rad) scale(${(a.size / CHIP_PX).toFixed(4)})`;
    }
    const still =
      !a.next && !a.riding && Math.abs(wanted - a.shown) < 0.02 &&
      (!spot || (Math.abs(spot.x - a.x) < 0.1 && Math.abs(a.vx) < 1 && Math.abs(spot.size - a.size) < 0.1 && (spot.y !== undefined ? Math.abs(spot.y - a.y) < 0.1 && Math.abs(a.vy) < 1 : !a.airborne)));
    return !still;
  }
}
