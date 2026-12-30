/**
 * Resistance for dragging past an edge: the further the finger goes, the less the
 * element follows, and it never travels further than `limit`. Same curve iOS uses
 * for overscroll.
 */
export function rubberBand(distance: number, limit: number, stiffness = 0.55): number {
  if (distance <= 0 || limit <= 0) return 0;
  return (distance * limit * stiffness) / (limit + stiffness * distance);
}
