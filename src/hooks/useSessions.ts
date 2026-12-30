import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { FUNCTIONS_URL } from '@/lib/functionsUrl';
import { Session, SessionWithPlayers, SessionPlayerWithDetails, SessionPaymentInput } from '@/types/database';
import { toast } from '@/hooks/use-toast';
import { logError } from '@/lib/errorLog';

/** How many sessions these homegames have between them, or null if the count failed. */
export async function countSessionsIn(homegameIds: string[]): Promise<number | null> {
  const { count, error } = await supabase
    .from('sessions')
    .select('*', { count: 'exact', head: true })
    .in('homegame_id', homegameIds);
  return error ? null : count ?? 0;
}

interface SessionPlayerInput {
  player_id: string;
  buy_in: number;
  cash_out: number;
}

/** RLS doesn't raise when the caller may not change a row, it just matches none. */
const assertChanged = (rows: unknown[] | null) => {
  if (!rows?.length) throw new Error('Session not found, or only an owner can change it');
};

const toPlayerRows = (players: SessionPlayerInput[]) =>
  players.map(({ player_id, buy_in, cash_out }) => ({ player_id, buy_in, cash_out }));

const toPaymentRows = (payments: SessionPaymentInput[]) =>
  payments.map(({ from_player_id, to_player_id, amount }) => ({ from_player_id, to_player_id, amount }));

export function useSessions(homegameId: string | undefined, homegameName?: string) {
  const [sessions, setSessions] = useState<SessionWithPlayers[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSessions = useCallback(async () => {
    if (!homegameId) return;
    
    try {
      const { data, error } = await supabase
        .from('sessions')
        .select(`
          *,
          session_players (
            *,
            player:players (*)
          ),
          session_payments (
            *,
            from_player:players!session_payments_from_player_id_fkey (*),
            to_player:players!session_payments_to_player_id_fkey (*)
          )
        `)
        .eq('homegame_id', homegameId)
        .order('date', { ascending: false })
        .order('created_at', { referencedTable: 'session_payments', ascending: true });

      if (error) throw error;
      setSessions(data as unknown as SessionWithPlayers[]);
    } catch (err) {
      console.error('Error fetching sessions:', err);
      toast({
        title: 'Error',
        description: 'Failed to load sessions',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [homegameId]);

  useEffect(() => {
    if (homegameId) {
      fetchSessions();
    }
  }, [homegameId, fetchSessions]);

  const createSession = async (
    date: string,
    players: SessionPlayerInput[],
    notes?: string,
    payments: SessionPaymentInput[] = []
  ) => {
    if (!homegameId) return { error: new Error('No homegame') };

    try {
      // One transaction: the session, its players and its payments save together or not at all.
      const { data: sessionData, error: sessionError } = await supabase.rpc('create_session', {
        p_homegame_id: homegameId,
        p_date: date,
        p_notes: notes ?? '',
        p_players: toPlayerRows(players),
        p_payments: toPaymentRows(payments),
      });

      if (sessionError) throw sessionError;

      // Send push notifications to homegame members
      try {
          const { data: { session: authSession } } = await supabase.auth.getSession();
        await fetch(`${FUNCTIONS_URL}/send-push-notification`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authSession?.access_token}`,
          },
          body: JSON.stringify({
            homegame_id: homegameId,
            session_date: date,
            homegame_name: homegameName || '',
          }),
        });
      } catch (pushErr) {
        console.error('Push notification error (non-blocking):', pushErr);
      }

      toast({
        title: 'Success',
        description: 'Session logged successfully',
      });
      
      await fetchSessions();
      return { error: null, session: sessionData };
    } catch (err) {
      console.error('Error creating session:', err);
      logError({ kind: 'save_failed', action: 'useSessions.createSession', error: err, homegameId });
      toast({
        title: 'Error',
        description: 'Failed to create session',
        variant: 'destructive',
      });
      return { error: err };
    }
  };

  const updateSession = async (
    sessionId: string,
    date: string,
    players: SessionPlayerInput[],
    notes?: string,
    payments: SessionPaymentInput[] = []
  ) => {
    try {
      // One transaction: a dropped connection can't leave the session without its players.
      const { error } = await supabase.rpc('update_session', {
        p_session_id: sessionId,
        p_date: date,
        p_notes: notes ?? '',
        p_players: toPlayerRows(players),
        p_payments: toPaymentRows(payments),
      });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Session updated successfully',
      });
      
      await fetchSessions();
      return { error: null };
    } catch (err) {
      console.error('Error updating session:', err);
      logError({ kind: 'save_failed', action: 'useSessions.updateSession', error: err, homegameId });
      toast({
        title: 'Error',
        description: 'Failed to update session',
        variant: 'destructive',
      });
      return { error: err };
    }
  };

  const deleteSession = async (sessionId: string) => {
    try {
      const { data, error } = await supabase
        .from('sessions')
        .delete()
        .eq('id', sessionId)
        .select('id');

      if (error) throw error;
      assertChanged(data);

      setSessions(prev => prev.filter(s => s.id !== sessionId));
      toast({
        title: 'Success',
        description: 'Session deleted',
      });
      return { error: null };
    } catch (err) {
      console.error('Error deleting session:', err);
      logError({ kind: 'save_failed', action: 'useSessions.deleteSession', error: err, homegameId });
      toast({
        title: 'Error',
        description: 'Failed to delete session',
        variant: 'destructive',
      });
      return { error: err };
    }
  };

  const markSettled = async (sessionId: string, settled: boolean) => {
    try {
      const { data, error } = await supabase
        .from('sessions')
        .update({ is_settled: settled })
        .eq('id', sessionId)
        .select('id');

      if (error) throw error;
      assertChanged(data);

      setSessions(prev => 
        prev.map(s => s.id === sessionId ? { ...s, is_settled: settled } : s)
      );
      return { error: null };
    } catch (err) {
      console.error('Error updating session:', err);
      logError({ kind: 'save_failed', action: 'useSessions.markSettled', error: err, homegameId });
      toast({
        title: 'Error',
        description: 'Failed to update session',
        variant: 'destructive',
      });
      return { error: err };
    }
  };

  return {
    sessions,
    loading,
    createSession,
    updateSession,
    deleteSession,
    markSettled,
    refetch: fetchSessions,
  };
}
