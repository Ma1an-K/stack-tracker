/**
 * The shapes the gold's lower edge can take, and the maths that moves it.
 * Everything is in px from the top left of the page. An Edge gives the height
 * of the black below it at each x.
 */
export type Edge = (x: number) => number;

/** Rounds the top corners of a block spanning `left` to `right`. */
function corner(x: number, left: number, right: number, top: number, radius: number): number {
  const r = Math.min(radius, (right - left) / 2);
  const inset = Math.min(x - left, right - x);
  return inset < r ? top + r - Math.sqrt(Math.max(0, r * r - (r - inset) ** 2)) : top;
}

/** A plain rounded sheet: Home, and any page still loading. */
export const sheet = (width: number, top: number, radius = 28): Edge => (x) =>
  corner(Math.min(width, Math.max(0, x)), 0, width, top, radius);

export interface Step {
  left: number;
  right: number;
  top: number;
}

/** Separate blocks standing on a base line: the podium. */
export const steps = (blocks: Step[], base: number, radius = 18): Edge => (x) => {
  const on = blocks.find((b) => x >= b.left && x <= b.right);
  return on ? corner(x, on.left, on.right, on.top, radius) : base;
};

export type Point = readonly [x: number, y: number];

/** A smooth line through every point, level before the first and after the last. */
export const line = (points: Point[]): Edge => (x) => {
  const last = points.length - 1;
  if (x <= points[0][0]) return points[0][1];
  if (x >= points[last][0]) return points[last][1];
  let i = 0;
  while (points[i + 1][0] < x) i++;
  const [ax, ay] = points[i];
  const [bx, by] = points[i + 1];
  const t = (x - ax) / (bx - ax);
  // 0.46 rather than the usual 0.5: a touch less overshoot at sharp turns.
  const slopeIn = i === 0 ? 0 : (by - points[i - 1][1]) * 0.46;
  const slopeOut = i + 1 === last ? 0 : (points[i + 2][1] - ay) * 0.46;
  return (2 * t ** 3 - 3 * t * t + 1) * ay + (t ** 3 - 2 * t * t + t) * slopeIn + (-2 * t ** 3 + 3 * t * t) * by + (t ** 3 - t * t) * slopeOut;
};

/** 0 to 1 with one small overshoot, for progress `p` through a move. */
export const settle = (p: number): number => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-5.4 * p) * Math.cos(6 * p));

/** Where the centre of a chip of radius `r` sits when it rests on the edge at `x`. */
export function restOn(edge: Edge, x: number, r: number): number {
  let y = Infinity;
  for (let d = -r; d <= r; d += 2) y = Math.min(y, edge(x + d) - Math.sqrt(r * r - d * d));
  return y;
}

/**
 * How far each podium step stands below the first, by profit. Second and third are
 * always a little lower, so a tie or a loss still reads as a podium.
 */
export function podiumDrops(profits: number[], most = 62, gap = 10): number[] {
  const best = Math.max(profits[0] ?? 0, 0);
  let floor = 0;
  return profits.map((profit, i) => {
    if (i === 0) return 0;
    const share = best > 0 ? Math.max(0, profit) / best : 0;
    floor = Math.min(most, Math.max((1 - share) * most, floor + gap));
    return floor;
  });
}
