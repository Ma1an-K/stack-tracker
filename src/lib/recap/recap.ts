import type { Player, SessionTransfer, SessionWithPlayers } from '@/types/database';
import { calculateLeaderboard } from '@/lib/leaderboard';
import { computeHomegameBadges, sortBadges, type PlayerBadge } from '@/lib/badges';
import { settleSession } from '@/lib/sessions/settle';
import { roundToCent, transfersOf } from '@/lib/settlement/settle';

export interface RecapResult { player: Player; profit: number }
export interface RankMove { player: Player; from: number | null; to: number; passed: Player[] }

export interface Recap {
  session: SessionWithPlayers;
  /** Best result first. */
  results: RecapResult[];
  /** More than one when the top result is tied; empty when nobody finished ahead. */
  winners: RecapResult[];
  pot: number;
  moves: RankMove[];
  earned: { player: Player; badge: PlayerBadge }[];
  transfers: SessionTransfer[];
}

const isBefore = (a: SessionWithPlayers, b: SessionWithPlayers) =>
  a.date < b.date || (a.date === b.date && (a.created_at ?? '') < (b.created_at ?? ''));

/** Position on the Leaderboard before this Session and after it, for everyone on it. */
export function rankShift(before: SessionWithPlayers[], after: SessionWithPlayers[], players: Player[]) {
  const was = calculateLeaderboard(before, players).map((s) => s.player.id);
  const now = calculateLeaderboard(after, players).map((s) => s.player);
  return now.map((player, i) => {
    const old = was.indexOf(player.id);
    return {
      player,
      from: old < 0 ? null : old + 1,
      to: i + 1,
      passed: old < 0 ? [] : now.slice(i + 1).filter((p) => { const o = was.indexOf(p.id); return o >= 0 && o < old; }),
    };
  });
}

export function buildRecap(session: SessionWithPlayers, sessions: SessionWithPlayers[], players: Player[], disabledBadges: string[] = []): Recap {
  const before = sessions.filter((s) => s.id !== session.id && isBefore(s, session));
  const after = [...before, session];

  const results = session.session_players
    .map((sp) => ({ player: sp.player, profit: roundToCent(Number(sp.cash_out) - Number(sp.buy_in)) }))
    .sort((a, b) => b.profit - a.profit);
  const best = results[0]?.profit ?? 0;

  const had = computeHomegameBadges(before, players, disabledBadges);
  const has = computeHomegameBadges(after, players, disabledBadges);
  const earned = players.flatMap((player) => {
    const old = new Set((had.get(player.id) ?? []).map((b) => b.badge.id));
    return sortBadges((has.get(player.id) ?? []).filter((b) => !old.has(b.badge.id))).map((badge) => ({ player, badge }));
  });

  return {
    session,
    results,
    winners: best > 0 ? results.filter((r) => r.profit === best) : [],
    pot: session.session_players.reduce((sum, sp) => sum + Number(sp.buy_in), 0),
    // A first ever game has no standings to climb.
    moves: before.length === 0 ? [] : rankShift(before, after, players).filter((m) => m.from !== null && m.to < m.from),
    earned: before.length === 0 ? [] : earned,
    transfers: transfersOf(settleSession(session.session_players, session.session_payments ?? [])),
  };
}

export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

export function listNames(names: string[]): string {
  if (names.length < 2) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
