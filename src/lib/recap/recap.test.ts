import { describe, expect, it } from 'vitest';
import type { Player, SessionWithPlayers } from '@/types/database';
import { buildRecap, listNames, ordinal } from './recap';

const player = (id: string): Player => ({ id, homegame_id: 'hg', name: id, is_active: true, user_id: null, created_at: '', updated_at: '' });
const [ann, bob, cat] = ['Ann', 'Bob', 'Cat'].map(player);
const everyone = [ann, bob, cat];

/** One Session: each Player bought in for 100 and ended with their Profit on top. */
const night = (id: string, date: string, profits: [Player, number][], created_at = date): SessionWithPlayers => ({
  id, homegame_id: 'hg', date, notes: null, is_settled: false, created_at, updated_at: created_at, session_payments: [],
  session_players: profits.map(([p, profit]) => ({
    id: `${id}-${p.id}`, session_id: id, player_id: p.id, buy_in: 100, cash_out: 100 + profit, created_at, updated_at: created_at, player: p,
  })),
});

describe('buildRecap', () => {
  const first = night('s1', '2026-11-05', [[ann, 50], [bob, -20], [cat, -30]]);
  const second = night('s2', '2026-11-12', [[ann, -60], [bob, -10], [cat, 70]]);

  it('orders results, names the winner and adds up the buy-ins', () => {
    const recap = buildRecap(second, [second, first], everyone);
    expect(recap.results.map((r) => [r.player.name, r.profit])).toEqual([['Cat', 70], ['Bob', -10], ['Ann', -60]]);
    expect(recap.winners.map((w) => w.player.name)).toEqual(['Cat']);
    expect(recap.pot).toBe(300);
  });

  it('says who climbed the Leaderboard and who they passed', () => {
    const { moves } = buildRecap(second, [second, first], everyone);
    expect(moves.map((m) => [m.player.name, m.from, m.to, m.passed.map((p) => p.name)])).toEqual([['Cat', 3, 1, ['Ann', 'Bob']]]);
  });

  it('looks back only at earlier nights, so an old recap never changes', () => {
    const alone = buildRecap(first, [first], everyone);
    expect(buildRecap(first, [second, first], everyone)).toEqual(alone);
    expect(alone.moves).toEqual([]);
    expect(alone.earned).toEqual([]);
  });

  it('puts two Sessions on one date in the order they were logged', () => {
    const later = night('s3', '2026-11-12', [[ann, 200], [bob, -100], [cat, -100]], '2026-11-12T23:00');
    const early = { ...second, created_at: '2026-11-12T20:00' };
    const { moves } = buildRecap(later, [later, early, first], everyone);
    expect(moves.map((m) => [m.player.name, m.from, m.to])).toEqual([['Ann', 2, 1]]);
  });

  it('shares the win on a tie, and has no winner when nobody finished ahead', () => {
    expect(buildRecap(night('t', '2026-11-19', [[ann, 40], [bob, 40], [cat, -80]]), [], everyone).winners).toHaveLength(2);
    expect(buildRecap(night('e', '2026-11-19', [[ann, 0], [bob, 0]]), [], everyone).winners).toEqual([]);
  });

  it('works out who pays who', () => {
    const { transfers } = buildRecap(first, [first], everyone);
    expect(transfers.map((t) => [t.from.name, t.to.name, t.amount]).sort()).toEqual([['Bob', 'Ann', 20], ['Cat', 'Ann', 30]]);
  });
});

it('writes places and lists of names', () => {
  expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101, 111].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '101st', '111th']);
  expect([[], ['Ann'], ['Ann', 'Bob'], ['Ann', 'Bob', 'Cat']].map(listNames)).toEqual(['', 'Ann', 'Ann and Bob', 'Ann, Bob and Cat']);
});
