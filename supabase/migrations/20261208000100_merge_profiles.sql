-- Merge a guest profile into a wallet profile when the guest signs in with a wallet
-- that already has a profile. Called only from server code (service role).
create or replace function merge_profiles(p_from uuid, p_into uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_from = p_into then return; end if;

  insert into profile_types (profile_id, type)
    select p_into, type from profile_types where profile_id = p_from
    on conflict do nothing;

  insert into interests (profile_id, category_id, weight)
    select p_into, category_id, weight from interests where profile_id = p_from
    on conflict (profile_id, category_id) do update set weight = greatest(interests.weight, excluded.weight);

  insert into watchlist (profile_id, coin_id, added_at)
    select p_into, coin_id, added_at from watchlist where profile_id = p_from
    on conflict do nothing;

  update calls        set profile_id = p_into where profile_id = p_from;
  update mirror_cards set profile_id = p_into where profile_id = p_from;

  -- only ever deletes a guest (wallet-less) profile
  delete from profiles where id = p_from and wallet is null;
end $$;

revoke execute on function merge_profiles(uuid, uuid) from public, anon, authenticated;
grant  execute on function merge_profiles(uuid, uuid) to service_role;
