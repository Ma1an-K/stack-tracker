import { describe, expect, it } from 'vitest';
import { line, podiumDrops, restOn, settle, sheet, steps } from './shapes';

describe('sheet', () => {
  it('is level in the middle and rounded at both ends', () => {
    const edge = sheet(390, 200, 28);
    expect(edge(195)).toBe(200);
    expect(edge(0)).toBe(228);
    expect(edge(390)).toBe(228);
    expect(edge(14)).toBeCloseTo(edge(376));
  });
});

describe('steps', () => {
  it('stands each block on the base line', () => {
    const edge = steps([{ left: 10, right: 110, top: 100 }, { left: 120, right: 220, top: 60 }], 300);
    expect(edge(60)).toBe(100);
    expect(edge(170)).toBe(60);
    expect(edge(115)).toBe(300);
  });
});

describe('line', () => {
  const points = [[0, 50], [10, 20], [20, 80], [30, 40]] as const;
  it('passes through every point, so the drawing never lies about a result', () => {
    const edge = line([...points]);
    for (const [x, y] of points) expect(edge(x)).toBeCloseTo(y);
  });
  it('stays level outside them', () => {
    const edge = line([...points]);
    expect(edge(-20)).toBe(50);
    expect(edge(99)).toBe(40);
  });
});

it('settles at exactly 1, having gone slightly past it', () => {
  expect(settle(-1)).toBe(0);
  expect(settle(1)).toBe(1);
  expect(Math.max(...Array.from({ length: 100 }, (_, i) => settle(i / 100)))).toBeGreaterThan(1);
});

it('rests a chip on the highest thing under it', () => {
  expect(restOn(() => 200, 50, 20)).toBe(180);
  // Half over a taller step: it sits on the step's corner, higher than on the flat.
  expect(restOn((x) => (x > 60 ? 190 : 200), 50, 20)).toBeLessThan(180);
});

describe('podiumDrops', () => {
  it('goes by profit', () => {
    const [first, second, third] = podiumDrops([300, 150, 0], 60, 10);
    expect([first, second, third]).toEqual([0, 30, 60]);
  });
  it('still steps down for a tie, a loss, or when nobody is up', () => {
    expect(podiumDrops([100, 100, 100], 60, 10)).toEqual([0, 10, 20]);
    expect(podiumDrops([-5, -10, -20], 60, 10)).toEqual([0, 60, 60]);
  });
});
