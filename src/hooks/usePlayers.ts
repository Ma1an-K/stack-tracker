import { useState, useEffect, useLayoutEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Player } from '@/types/database';
import { toast } from '@/hooks/use-toast';
import { registerRoster } from '@/lib/playerChips';
import { logError } from '@/lib/errorLog';

export function usePlayers(homegameId: string | undefined) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPlayers = useCallback(async () => {
    if (!homegameId) return;
    
    try {
      const { data, error } = await supabase
        .from('players')
        .select('*')
        .eq('homegame_id', homegameId)
        .order('name');

      if (error) throw error;
      registerRoster(data as Player[]);
      setPlayers(data as Player[]);
    } catch (err) {
      console.error('Error fetching players:', err);
      toast({
        title: 'Error',
        description: 'Failed to load players',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [homegameId]);

  useEffect(() => {
    if (homegameId) {
      fetchPlayers();
    }
  }, [homegameId, fetchPlayers]);

  // Adding a player deals them a chip straight away, not on the next load.
  useLayoutEffect(() => {
    if (players.length > 0) registerRoster(players);
  }, [players]);

  /**
   * linkUserId links the new player to an account (host setup adds the owner as
   * "You"). quiet skips the success toast when several players are added at once.
   */
  const addPlayer = async (name: string, opts?: { linkUserId?: string; quiet?: boolean }) => {
    if (!homegameId) return { error: new Error('No homegame'), player: null };

    try {
      const { data, error } = await supabase
        .from('players')
        .insert({
          homegame_id: homegameId,
          name: name.trim(),
          ...(opts?.linkUserId ? { user_id: opts.linkUserId } : {}),
        })
        .select()
        .single();

      if (error) throw error;
      
      setPlayers(prev => [...prev, data as Player].sort((a, b) => a.name.localeCompare(b.name)));
      if (!opts?.quiet) {
        toast({
          title: 'Success',
          description: `${name} added to the player list`,
        });
      }
      return { error: null, player: data as Player };
    } catch (err) {
      console.error('Error adding player:', err);
      const isDuplicate = (err as { code?: string }).code === '23505';
      // Duplicates are a user mistake, not a bug: toast only, don't log.
      if (!isDuplicate) logError({ kind: 'save_failed', action: 'usePlayers.addPlayer', error: err, homegameId });
      if (isDuplicate) {
        toast({
          title: 'Error',
          description: 'A player with this name already exists',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Error',
          description: 'Failed to add player',
          variant: 'destructive',
        });
      }
      return { error: err, player: null };
    }
  };

  const updatePlayer = async (playerId: string, updates: Partial<Player>) => {
    try {
      const { data, error } = await supabase
        .from('players')
        .update(updates)
        .eq('id', playerId)
        .select()
        .single();

      if (error) throw error;
      
      setPlayers(prev => 
        prev.map(p => p.id === playerId ? data as Player : p)
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      return { error: null };
    } catch (err) {
      console.error('Error updating player:', err);
      logError({ kind: 'save_failed', action: 'usePlayers.updatePlayer', error: err, homegameId });
      toast({
        title: 'Error',
        description: 'Failed to update player',
        variant: 'destructive',
      });
      return { error: err };
    }
  };

  const deletePlayer = async (playerId: string) => {
    try {
      const { error } = await supabase
        .from('players')
        .delete()
        .eq('id', playerId);

      if (error) throw error;
      
      setPlayers(prev => prev.filter(p => p.id !== playerId));
      toast({
        title: 'Success',
        description: 'Player removed',
      });
      return { error: null };
    } catch (err) {
      console.error('Error deleting player:', err);
      logError({ kind: 'save_failed', action: 'usePlayers.deletePlayer', error: err, homegameId });
      toast({
        title: 'Error',
        description: 'Failed to delete player. They may have session history.',
        variant: 'destructive',
      });
      return { error: err };
    }
  };

  return {
    players,
    activePlayers: players.filter(p => p.is_active),
    loading,
    addPlayer,
    updatePlayer,
    deletePlayer,
    refetch: fetchPlayers,
  };
}
