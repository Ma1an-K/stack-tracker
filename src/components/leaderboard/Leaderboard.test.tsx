import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Player, SessionWithPlayers } from '@/types/database';

vi.mock('@/contexts/AuthContext', () => ({ useAuthContext: () => ({ user: { id: 'u-bob' }, homegame: { disabled_badges: [] } }) }));

import { Leaderboard } from './Leaderboard';

const player = (name: string): Player => ({ id: name, homegame_id: 'hg', name, is_active: true, user_id: `u-${name.toLowerCase()}`, created_at: '', updated_at: '' });
const players = ['Ann', 'Bob', 'Cat', 'Dan'].map(player);
const profits = [90, 30, -40, -80];
const session: SessionWithPlayers = {
  id: 's', homegame_id: 'hg', date: new Date().toISOString().slice(0, 10), notes: null, is_settled: false, created_at: '', updated_at: '', session_payments: [],
  session_players: players.map((p, i) => ({ id: p.id, session_id: 's', player_id: p.id, buy_in: 100, cash_out: 100 + profits[i], created_at: '', updated_at: '', player: p })),
};
const reduceMotion = (on: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: on && query.includes('reduced-motion'), media: query, addEventListener: () => {}, removeEventListener: () => {} }));
const opening = (container: HTMLElement) => container.querySelector('[data-open] .podium') !== null;

beforeEach(() => { vi.useFakeTimers(); reduceMotion(false); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('puts the top three on the podium, the rest in the list, and says how far off you are', () => {
  render(<Leaderboard sessions={[session]} players={players} currency="$" />);
  expect(screen.getByText("You're 2nd, $60.00 behind Ann")).toBeInTheDocument();
  const [podium, rest] = screen.getAllByRole('list');
  expect(podium.children).toHaveLength(3);
  expect(rest).toHaveTextContent('Dan');
});

it('builds the podium once, when the page opens', () => {
  const { container } = render(<Leaderboard sessions={[session]} players={players} currency="$" />);
  expect(opening(container)).toBe(true);
  act(() => { vi.advanceTimersByTime(2000); });
  expect(opening(container)).toBe(false);
  fireEvent.mouseDown(screen.getByRole('tab', { name: 'Year' }), { button: 0 });
  expect(opening(container)).toBe(false);
});

it('waits for the results before building it', () => {
  const { container, rerender } = render(<Leaderboard sessions={[]} players={players} currency="$" />);
  act(() => { vi.advanceTimersByTime(5000); });
  rerender(<Leaderboard sessions={[session]} players={players} currency="$" />);
  expect(opening(container)).toBe(true);
});

it('is simply there with reduced motion on', () => {
  reduceMotion(true);
  const { container } = render(<Leaderboard sessions={[session]} players={players} currency="$" />);
  expect(opening(container)).toBe(false);
});
