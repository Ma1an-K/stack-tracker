-- create_session / update_session: save a session, its players and its payments in
-- one transaction. The client used to do this in 3-4 separate requests, so a
-- dropped connection (iOS Safari "Load failed") could leave a session with no
-- players or no payments.
--
-- SECURITY INVOKER: the existing RLS policies still decide who may do what.
-- update_session refuses outright when the caller can't update the session row
-- (only owners can), instead of carrying on and inserting a second set of players.

create or replace function public.create_session(
  p_homegame_id uuid,
  p_date date,
  p_notes text,
  p_players jsonb,
  p_payments jsonb default '[]'::jsonb
)
returns public.sessions
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_session public.sessions;
begin
  if jsonb_typeof(p_players) is distinct from 'array' or jsonb_array_length(p_players) = 0 then
    raise exception 'A session needs at least one player';
  end if;
  if jsonb_typeof(coalesce(p_payments, '[]'::jsonb)) <> 'array' then
    raise exception 'payments must be an array';
  end if;

  insert into public.sessions (homegame_id, date, notes)
  values (p_homegame_id, p_date, nullif(p_notes, ''))
  returning * into v_session;

  insert into public.session_players (session_id, player_id, buy_in, cash_out)
  select v_session.id, x.player_id, x.buy_in, x.cash_out
  from jsonb_to_recordset(p_players) as x(player_id uuid, buy_in numeric, cash_out numeric);

  insert into public.session_payments (session_id, from_player_id, to_player_id, amount)
  select v_session.id, x.from_player_id, x.to_player_id, x.amount
  from jsonb_to_recordset(coalesce(p_payments, '[]'::jsonb))
    as x(from_player_id uuid, to_player_id uuid, amount numeric);

  return v_session;
end;
$$;

create or replace function public.update_session(
  p_session_id uuid,
  p_date date,
  p_notes text,
  p_players jsonb,
  p_payments jsonb default '[]'::jsonb
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if jsonb_typeof(p_players) is distinct from 'array' or jsonb_array_length(p_players) = 0 then
    raise exception 'A session needs at least one player';
  end if;
  if jsonb_typeof(coalesce(p_payments, '[]'::jsonb)) <> 'array' then
    raise exception 'payments must be an array';
  end if;

  update public.sessions
  set date = p_date, notes = nullif(p_notes, '')
  where id = p_session_id;

  if not found then
    raise exception 'Session not found, or only an owner can edit it'
      using errcode = '42501';
  end if;

  delete from public.session_players where session_id = p_session_id;

  insert into public.session_players (session_id, player_id, buy_in, cash_out)
  select p_session_id, x.player_id, x.buy_in, x.cash_out
  from jsonb_to_recordset(p_players) as x(player_id uuid, buy_in numeric, cash_out numeric);

  delete from public.session_payments where session_id = p_session_id;

  insert into public.session_payments (session_id, from_player_id, to_player_id, amount)
  select p_session_id, x.from_player_id, x.to_player_id, x.amount
  from jsonb_to_recordset(coalesce(p_payments, '[]'::jsonb))
    as x(from_player_id uuid, to_player_id uuid, amount numeric);
end;
$$;

revoke all on function public.create_session(uuid, date, text, jsonb, jsonb) from public, anon;
revoke all on function public.update_session(uuid, date, text, jsonb, jsonb) from public, anon;
grant execute on function public.create_session(uuid, date, text, jsonb, jsonb) to authenticated, service_role;
grant execute on function public.update_session(uuid, date, text, jsonb, jsonb) to authenticated, service_role;
