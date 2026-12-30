import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Player } from '@/types/database';

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), toast: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: mocks.rpc } }));
vi.mock('@/hooks/use-toast', () => ({ toast: mocks.toast }));
vi.mock('@/lib/errorLog', () => ({ logError: vi.fn() }));

import { chipOf, registerRoster } from '@/lib/playerChips';
import { PlayerList } from './PlayerList';

const player = (id: string, name: string, day: number, user_id: string | null = null): Player => ({
  id, name, user_id, homegame_id: 'hg', is_active: true, created_at: `2026-01-0${day}`, updated_at: '',
});
const players = [player('a', 'Alex', 1, 'me'), player('b', 'Ben', 2, 'them'), player('c', 'Chris', 3)];
const noop = async () => ({ error: null });
const onChipSaved = vi.fn();
const show = (isOwner: boolean) =>
  render(
    <PlayerList players={players} loading={false} isOwner={isOwner} currentUserId="me" onAddPlayer={noop} onUpdatePlayer={noop} onDeletePlayer={noop} onChipSaved={onChipSaved} />,
  );

beforeEach(() => {
  vi.clearAllMocks();
  mocks.rpc.mockResolvedValue({ error: null });
  registerRoster(players);
});

describe('changing a chip', () => {
  it('is offered to a member for their own Player only', () => {
    show(false);
    expect(screen.getByRole('button', { name: 'Change your chip' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: "Change Ben's chip" })).not.toBeInTheDocument();
  });

  it('is offered to an owner for everyone', () => {
    show(true);
    expect(screen.getByRole('button', { name: "Change Chris's chip" })).toBeInTheDocument();
  });

  it('saves the pick, even one somebody else has, and shows it at once', async () => {
    show(false);
    fireEvent.click(screen.getByRole('button', { name: 'Change your chip' }));
    expect(screen.getByRole('radio', { name: 'Ruby rose gold' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'Sapphire gold, used by Ben' }));
    expect(mocks.rpc).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Use this chip' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mocks.rpc).toHaveBeenCalledWith('set_player_chip', { p_player_id: 'a', p_chip: 'sapphire-gold' });
    expect(chipOf('a').clay.name).toBe('sapphire-gold');
    expect(chipOf('b').clay.name).toBe('sapphire-gold');
    expect(onChipSaved).toHaveBeenCalled();
  });

  it('keeps the picker open and the old chip when the save fails', async () => {
    mocks.rpc.mockResolvedValue({ error: { message: 'offline' } });
    show(false);
    fireEvent.click(screen.getByRole('button', { name: 'Change your chip' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Peridot lime' }));
    fireEvent.click(screen.getByRole('button', { name: 'Use this chip' }));
    await waitFor(() => expect(mocks.toast).toHaveBeenCalled());
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(chipOf('a').clay.name).toBe('ruby-rose-gold');
  });
});
