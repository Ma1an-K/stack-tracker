begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

-- Homegame G: owner O, admin A, member M (claimed P1), former member F (still linked to P3).
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000017a0', 'chip_o@example.test', '{"username":"chip_o"}'),
  ('00000000-0000-0000-0000-0000000017a1', 'chip_a@example.test', '{"username":"chip_a"}'),
  ('00000000-0000-0000-0000-0000000017a2', 'chip_m@example.test', '{"username":"chip_m"}'),
  ('00000000-0000-0000-0000-0000000017a3', 'chip_f@example.test', '{"username":"chip_f"}');
insert into public.homegames (id, user_id, name) values
  ('00000000-0000-0000-0000-00000000b701', '00000000-0000-0000-0000-0000000017a0', 'Chip G');
insert into public.homegame_members (homegame_id, user_id, role) values
  ('00000000-0000-0000-0000-00000000b701', '00000000-0000-0000-0000-0000000017a0', 'owner'),
  ('00000000-0000-0000-0000-00000000b701', '00000000-0000-0000-0000-0000000017a1', 'admin'),
  ('00000000-0000-0000-0000-00000000b701', '00000000-0000-0000-0000-0000000017a2', 'member')
  on conflict (homegame_id, user_id) do nothing;
insert into public.players (id, homegame_id, name, user_id) values
  ('00000000-0000-0000-0000-00000000c701', '00000000-0000-0000-0000-00000000b701', 'P1', '00000000-0000-0000-0000-0000000017a2'),
  ('00000000-0000-0000-0000-00000000c702', '00000000-0000-0000-0000-00000000b701', 'P2', null),
  ('00000000-0000-0000-0000-00000000c703', '00000000-0000-0000-0000-00000000b701', 'P3', '00000000-0000-0000-0000-0000000017a3');

select is((select chip from public.players where id = '00000000-0000-0000-0000-00000000c701'), null,
  'a new player has no picked chip');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000017a2","role":"authenticated"}';
select lives_ok($$select public.set_player_chip('00000000-0000-0000-0000-00000000c701', 'ruby-red')$$,
  'a member picks their own chip');
select is((select chip from public.players where id = '00000000-0000-0000-0000-00000000c701'), 'ruby-red',
  'the pick is saved');
select throws_ok($$select public.set_player_chip('00000000-0000-0000-0000-00000000c702', 'ruby-red')$$,
  '42501', null, 'a member can''t change another player''s chip');
select throws_ok($$select public.set_player_chip('00000000-0000-0000-0000-00000000c701', 'Not a chip!')$$,
  '23514', null, 'a badly formed chip name is refused');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000017a0","role":"authenticated"}';
select lives_ok($$select public.set_player_chip('00000000-0000-0000-0000-00000000c702', 'ruby-red')$$,
  'an owner picks for anyone, and two players may share a chip');
select lives_ok($$select public.set_player_chip('00000000-0000-0000-0000-00000000c702', null)$$,
  'a pick can be cleared');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000017a1","role":"authenticated"}';
select lives_ok($$select public.set_player_chip('00000000-0000-0000-0000-00000000c701', 'emerald-gold')$$,
  'an admin picks for anyone');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000017a3","role":"authenticated"}';
select throws_ok($$select public.set_player_chip('00000000-0000-0000-0000-00000000c703', 'ruby-red')$$,
  '42501', null, 'somebody who left the homegame can''t change their old player');
reset role;

select is((select name || '/' || user_id::text from public.players where id = '00000000-0000-0000-0000-00000000c701'),
  'P1/00000000-0000-0000-0000-0000000017a2', 'nothing but the chip changes');
select is(has_function_privilege('anon', 'public.set_player_chip(uuid, text)', 'execute'), false,
  'signed-out callers can''t call it');

select * from finish();
rollback;
