import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { SessionDataPoint } from '@/hooks/usePersonalStats';
import { StatsHero } from './StatsHero';

const history: SessionDataPoint[] = [20, -50, 1280.5].reduce<SessionDataPoint[]>(
  (all, profit, i) => [...all, { date: `2026-11-0${i + 1}`, sessionNumber: i + 1, profit, cumProfit: (all[i - 1]?.cumProfit ?? 0) + profit }],
  [],
);
const show = (h = history, total = 1250.5) =>
  render(<StatsHero history={h} total={total} sessions={h.length} currency="$" opening={false} />);

it('leads with your lifetime profit, with cents only when there are some', () => {
  show();
  expect(screen.getByText('+$1,250.50')).toBeInTheDocument();
  expect(screen.getByText('3 sessions')).toBeInTheDocument();
});

it('goes back through your games from the keyboard, and returns to now', () => {
  show();
  const slider = screen.getByRole('slider', { name: 'Profit after each game' });
  expect(slider).toHaveAttribute('aria-valuetext', 'Game 3 of 3, +$1,250.50');
  fireEvent.keyDown(slider, { key: 'ArrowLeft' });
  expect(screen.getByText('-$30')).toBeInTheDocument();
  expect(screen.getByText('Game 2 of 3')).toBeInTheDocument();
  expect(screen.getByText('Nov 2, -$50.00 that night')).toBeInTheDocument();
  fireEvent.keyDown(slider, { key: 'Home' });
  fireEvent.keyDown(slider, { key: 'ArrowLeft' });
  expect(screen.getByText('Game 1 of 3')).toBeInTheDocument();
  fireEvent.blur(slider);
  expect(screen.getByText('+$1,250.50')).toBeInTheDocument();
});

it('has no line to drag after a single game', () => {
  show(history.slice(0, 1), 20);
  expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  expect(screen.getByText('+$20')).toBeInTheDocument();
});
