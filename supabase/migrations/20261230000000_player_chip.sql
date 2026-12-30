-- The chip a Player picked. Null means the app deals one by join order. The name is only
-- checked for shape: the artwork lives in the app, which ignores a name it doesn't know.
alter table public.players
  add column if not exists chip text
  constraint players_chip_format check (chip ~ '^[a-z]+(-[a-z]+)*$' and length(chip) <= 40);

-- Members can't update players (RLS), and shouldn't be able to rename or unlink themselves,
-- so picking a chip is its own function: your own Player, or anyone's for an owner or admin.
create or replace function public.set_player_chip(p_player_id uuid, p_chip text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.players
  set chip = p_chip
  where id = p_player_id
    and (
      public.is_homegame_owner(auth.uid(), homegame_id)
      or (user_id = auth.uid() and public.is_homegame_member(auth.uid(), homegame_id))
    );

  if not found then
    raise exception 'Player not found, or not yours to change'
      using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.set_player_chip(uuid, text) from public, anon;
grant execute on function public.set_player_chip(uuid, text) to authenticated, service_role;
