begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

-- Homegame G: owner O, member M. Outsider X belongs to no game.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000016a0', 'save_o@example.test', '{"username":"save_o"}'),
  ('00000000-0000-0000-0000-0000000016a1', 'save_m@example.test', '{"username":"save_m"}'),
  ('00000000-0000-0000-0000-0000000016a2', 'save_x@example.test', '{"username":"save_x"}');
insert into public.homegames (id, user_id, name) values
  ('00000000-0000-0000-0000-00000000b601', '00000000-0000-0000-0000-0000000016a0', 'Save G');
insert into public.homegame_members (homegame_id, user_id, role) values
  ('00000000-0000-0000-0000-00000000b601', '00000000-0000-0000-0000-0000000016a0', 'owner'),
  ('00000000-0000-0000-0000-00000000b601', '00000000-0000-0000-0000-0000000016a1', 'member')
  on conflict (homegame_id, user_id) do nothing;
insert into public.players (id, homegame_id, name) values
  ('00000000-0000-0000-0000-00000000c601', '00000000-0000-0000-0000-00000000b601', 'P1'),
  ('00000000-0000-0000-0000-00000000c602', '00000000-0000-0000-0000-00000000b601', 'P2'),
  ('00000000-0000-0000-0000-00000000c603', '00000000-0000-0000-0000-00000000b601', 'P3');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000016a0","role":"authenticated"}';

-- create_session saves everything together.
create temp table created on commit drop as
  select (public.create_session(
    '00000000-0000-0000-0000-00000000b601', '2026-12-01', 'first',
    '[{"player_id":"00000000-0000-0000-0000-00000000c601","buy_in":50,"cash_out":80},
      {"player_id":"00000000-0000-0000-0000-00000000c602","buy_in":50,"cash_out":20}]',
    '[{"from_player_id":"00000000-0000-0000-0000-00000000c602","to_player_id":"00000000-0000-0000-0000-00000000c601","amount":30}]'
  )).id as id;
grant select on created to authenticated;

select is((select count(*)::int from public.session_players where session_id = (select id from created)), 2,
  'create_session saves the players');
select is((select count(*)::int from public.session_payments where session_id = (select id from created)), 1,
  'create_session saves the payments');

-- A bad player id fails the whole create: no session left behind.
select throws_ok(
  $$select public.create_session('00000000-0000-0000-0000-00000000b601', '2026-12-02', null,
    '[{"player_id":"00000000-0000-0000-0000-00000000c601","buy_in":10,"cash_out":10},
      {"player_id":"00000000-0000-0000-0000-0000000000ff","buy_in":10,"cash_out":10}]')$$,
  '23503', null, 'create_session with an unknown player fails');
select is((select count(*)::int from public.sessions where date = '2026-12-02'), 0,
  'a failed create leaves no session behind');

select throws_ok(
  $$select public.create_session('00000000-0000-0000-0000-00000000b601', '2026-12-03', null, '[]')$$,
  null, null, 'create_session refuses an empty player list');

-- A bad payment fails the whole update: the old players and payments survive.
select throws_ok(
  format($$select public.update_session(%L, '2026-12-05', 'changed',
    '[{"player_id":"00000000-0000-0000-0000-00000000c603","buy_in":10,"cash_out":10}]',
    '[{"from_player_id":"00000000-0000-0000-0000-0000000000ff","to_player_id":"00000000-0000-0000-0000-00000000c603","amount":5}]')$$,
    (select id from created)),
  '23503', null, 'update_session with an unknown payment player fails');
select is((select count(*)::int from public.session_players where session_id = (select id from created)), 2,
  'a failed update keeps the old players');
select is((select date from public.sessions where id = (select id from created)), '2026-12-01'::date,
  'a failed update keeps the old date');

-- The owner's update replaces players and payments.
select lives_ok(
  format($$select public.update_session(%L, '2026-12-06', 'edited',
    '[{"player_id":"00000000-0000-0000-0000-00000000c601","buy_in":40,"cash_out":40},
      {"player_id":"00000000-0000-0000-0000-00000000c603","buy_in":40,"cash_out":40}]')$$,
    (select id from created)),
  'owner updates the session');
select is((select string_agg(player_id::text, ',' order by player_id) from public.session_players
           where session_id = (select id from created)),
  '00000000-0000-0000-0000-00000000c601,00000000-0000-0000-0000-00000000c603',
  'update_session replaces the players');
select is((select count(*)::int from public.session_payments where session_id = (select id from created)), 0,
  'update_session replaces the payments');

-- A plain member can't edit: refused, not a second set of players.
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000016a1","role":"authenticated"}';
select throws_ok(
  format($$select public.update_session(%L, '2026-12-07', null,
    '[{"player_id":"00000000-0000-0000-0000-00000000c602","buy_in":1,"cash_out":1}]')$$,
    (select id from created)),
  '42501', null, 'a member cannot edit a session');

-- An outsider can't create a session in the game.
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000016a2","role":"authenticated"}';
select throws_ok(
  $$select public.create_session('00000000-0000-0000-0000-00000000b601', '2026-12-08', null,
    '[{"player_id":"00000000-0000-0000-0000-00000000c601","buy_in":1,"cash_out":1}]')$$,
  '42501', null, 'an outsider cannot create a session');

select * from finish();
rollback;
