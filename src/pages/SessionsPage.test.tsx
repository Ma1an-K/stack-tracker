import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const state = vi.hoisted(() => ({ isOwner: false }));

vi.mock('@/contexts/AuthContext', () => ({
  useAuthContext: () => ({
    homegame: { id: 'hg-1', name: 'Friday game', currency: '$' },
    isOwner: state.isOwner,
  }),
}));
vi.mock('@/contexts/LiveSessionContext', () => ({ useLiveSession: () => ({ liveSession: null }) }));
vi.mock('@/hooks/usePlayers', () => ({ usePlayers: () => ({ players: [] }) }));
vi.mock('@/hooks/useSessions', () => ({
  useSessions: () => ({
    sessions: [
      { id: 's1', homegame_id: 'hg-1', date: '2026-12-25', notes: null, is_settled: false, session_players: [], session_payments: [] },
    ],
    loading: false,
    updateSession: vi.fn(),
    deleteSession: vi.fn(),
    markSettled: vi.fn(),
  }),
}));

import { SessionsPage } from './SessionsPage';

const renderPage = () =>
  render(
    <MemoryRouter
      initialEntries={[{ pathname: '/sessions', state: { expandLatest: true } }]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <SessionsPage />
    </MemoryRouter>,
  );

beforeEach(() => {
  state.isOwner = false;
});

describe('SessionsPage session actions', () => {
  it('offers members only Share: the database lets only owners and admins change a session', () => {
    renderPage();
    expect(screen.getByRole('button', { name: /share/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^edit$/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /^delete$/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /mark settled/i })).toBeNull();
  });

  it('offers owners and admins edit, delete and settle', () => {
    state.isOwner = true;
    renderPage();
    expect(screen.getByRole('button', { name: /^edit$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^delete$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /mark settled/i })).toBeInTheDocument();
  });
});
