import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const state = vi.hoisted(() => ({
  homegame: null as { id: string; name: string; currency: string; role: string; icon_id: null } | null,
  maybeAutoOpen: vi.fn(),
  tourOpen: false,
  sessionCount: null as number | null,
  showTips: false,
  sessions: [] as unknown[],
  live: null as unknown,
  stats: [] as unknown[],
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuthContext: () => ({
    profile: { id: 'u1', username: 'dana', display_name: 'Dana' },
    homegames: state.homegame ? [state.homegame] : [],
    homegame: state.homegame,
    isOwner: false,
    selectHomegame: vi.fn(),
  }),
}));

vi.mock('@/contexts/TourContext', () => ({
  useTour: () => ({
    open: false,
    role: 'host',
    openTour: vi.fn(),
    closeTour: vi.fn(),
    maybeAutoOpen: state.maybeAutoOpen,
  }),
  useTourOpen: () => state.tourOpen,
}));

vi.mock('@/contexts/LiveSessionContext', () => ({ useLiveSession: () => ({ liveSession: state.live, totalBuyIn: 700, seatedCount: 1, loading: false }) }));
vi.mock('@/hooks/usePersonalStats', () => ({
  usePersonalStats: () => ({ homegameStats: state.stats, recentSessions: [], overallStats: null, loading: false }),
}));
vi.mock('@/hooks/usePlayers', () => ({ usePlayers: () => ({ players: [], loading: false }) }));
vi.mock('@/hooks/useSessions', () => ({ useSessions: () => ({ sessions: state.sessions, loading: false }) }));
vi.mock('@/hooks/useGettingStarted', () => ({
  useGettingStarted: () => ({ checklist: { visible: false }, sessionCount: state.sessionCount, onInviteShared: vi.fn() }),
}));
vi.mock('@/hooks/useTips', () => ({ useTips: () => ({ shouldShow: () => state.showTips, markSeen: vi.fn() }) }));
vi.mock('@/components/install/InstallBanner', () => ({ InstallBanner: () => null }));
vi.mock('@/components/home/NoHomegameHome', () => ({ NoHomegameHome: () => <p>No homegame home</p> }));

import { DashboardPage } from './DashboardPage';

const renderPage = () =>
  render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <DashboardPage />
    </MemoryRouter>,
  );

beforeEach(() => {
  state.maybeAutoOpen = vi.fn();
  state.homegame = null;
  state.tourOpen = false;
  state.sessionCount = null;
  state.showTips = false;
  state.sessions = [];
  state.live = null;
  state.stats = [];
});

describe('DashboardPage tour auto-open', () => {
  it('asks the tour to auto-open on mount with a homegame', () => {
    state.homegame = { id: 'hg-1', name: 'Friday game', currency: '$', role: 'owner', icon_id: null };
    renderPage();
    expect(state.maybeAutoOpen).toHaveBeenCalledTimes(1);
  });

  it('asks the tour to auto-open on mount with no homegame', () => {
    const { getByText } = renderPage();
    expect(getByText('No homegame home')).toBeInTheDocument();
    expect(state.maybeAutoOpen).toHaveBeenCalledTimes(1);
  });
});

describe('DashboardPage one-time tips and the tour', () => {
  const PLUS_TIP = 'Next game starts here';
  beforeEach(() => {
    state.homegame = { id: 'hg-1', name: 'Friday game', currency: '$', role: 'owner', icon_id: null };
    state.sessionCount = 1;
    state.showTips = true;
  });

  it('shows no home-plus tip while the tour is open', () => {
    state.tourOpen = true;
    const { queryByText } = renderPage();
    expect(queryByText(PLUS_TIP)).not.toBeInTheDocument();
  });

  it('shows the home-plus tip once the tour has closed', () => {
    state.tourOpen = true;
    const { queryByText, getByText, rerender } = renderPage();
    expect(queryByText(PLUS_TIP)).not.toBeInTheDocument();
    state.tourOpen = false;
    rerender(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <DashboardPage />
      </MemoryRouter>,
    );
    expect(getByText(PLUS_TIP)).toBeInTheDocument();
  });
});

describe('DashboardPage main card', () => {
  const seat = (id: string, name: string, buy_in: number, cash_out: number) => ({ player_id: id, buy_in, cash_out, player: { id, name } });
  beforeEach(() => {
    // Its own id: the page keeps the last homegame's sessions on screen while new ones load.
    state.homegame = { id: 'hg-card', name: 'Friday game', currency: '$', role: 'owner', icon_id: null };
    state.sessions = [{ id: 's1', date: '2026-11-12', session_players: [seat('a', 'Maya', 50, 0), seat('b', 'Ben', 50, 100)], session_payments: [] }];
  });

  it('leads with who won the last game', () => {
    const { getByRole } = renderPage();
    expect(getByRole('heading', { name: 'Ben won the night' })).toBeInTheDocument();
    expect(getByRole('link', { name: 'Start live game' })).toBeInTheDocument();
  });

  it('leads with the live game while there is one, keeping the last game as a row', () => {
    state.live = { id: 'l1', started_at: '2026-11-19T08:55:00Z', players: [{ player_id: 'a', buy_in: 350 }, { player_id: 'b', buy_in: 350, cash_out: 0 }] };
    const { getByText, getByRole, queryByRole } = renderPage();
    expect(getByRole('heading', { name: 'Live now' })).toBeInTheDocument();
    expect(getByText('$700')).toBeInTheDocument();
    expect(getByText('1 of 2 seated')).toBeInTheDocument();
    expect(getByRole('link', { name: 'Back to the table' })).toHaveAttribute('href', '/live-session');
    expect(getByText('Ben won')).toBeInTheDocument();
    expect(queryByRole('link', { name: 'Start live game' })).not.toBeInTheDocument();
  });

  it('never mentions money owed, for homegames that do not settle up in the app', () => {
    const player = { id: 'a', name: 'Maya' };
    state.stats = [{
      homegame: state.homegame, player, totalPlayers: 2, leaderboardPosition: 2, sessionHistory: [],
      stats: { sessionsPlayed: 1, totalProfit: -50 },
      pendingSettlements: [{ from: player, to: { id: 'b', name: 'Ben' }, amount: 50 }],
    }];
    const { container } = renderPage();
    expect(container.textContent).toContain("You're 2nd of 2");
    expect(container.textContent).not.toMatch(/owe|settle|pay/i);
  });
});
