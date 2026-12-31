import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it } from 'vitest';
import type { SessionWithPlayers } from '@/types/database';
import { PotSkyline } from './PotSkyline';

const night = (id: string, date: string, results: [name: string, buyIn: number, cashOut: number][]) =>
  ({
    id,
    date,
    session_players: results.map(([name, buy_in, cash_out]) => ({ buy_in, cash_out, player_id: name, player: { id: name, name } })),
  }) as unknown as SessionWithPlayers;

const show = (sessions: SessionWithPlayers[]) =>
  render(<MemoryRouter><PotSkyline sessions={sessions} currency="$" /></MemoryRouter>);

it('lists the nights oldest first, each with its pot and winner, linking to the recap', () => {
  show([
    night('b', '2026-11-12', [['Ann', 100, 250], ['Ben', 150, 0]]),
    night('a', '2026-11-05', [['Ann', 50, 0], ['Ben', 50, 100]]),
  ]);
  const links = screen.getAllByRole('link');
  expect(links.map((l) => l.getAttribute('aria-label'))).toEqual([
    '5 November, $100 pot, Ben won. Open the recap',
    '12 November, $250 pot, Ann won. Open the recap',
  ]);
  expect(links[0]).toHaveAttribute('href', '/recap/a');
});

it('names no winner when everyone broke even', () => {
  show([night('a', '2026-11-05', [['Ann', 50, 50], ['Ben', 50, 50]])]);
  expect(screen.getByRole('link')).toHaveAttribute('aria-label', '5 November, $100 pot. Open the recap');
});

it('stops at the last eight nights', () => {
  show(Array.from({ length: 12 }, (_, i) => night(`n${i}`, `2026-11-${String(20 - i).padStart(2, '0')}`, [['Ann', 50, 100]])));
  expect(screen.getAllByRole('link')).toHaveLength(8);
});
