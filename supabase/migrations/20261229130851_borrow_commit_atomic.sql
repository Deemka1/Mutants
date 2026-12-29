alter table public.borrow_grants add column if not exists clan_id uuid references public.clans(id) on delete set null;
-- Atomically consume a one-battle borrow grant with the PvE game operation.
create or replace function public.commit_game_operation_with_borrow(
 p_user_id uuid,p_client_request_id text,p_state jsonb,p_result jsonb,p_borrow_grant_id uuid
) returns void language plpgsql security invoker set search_path=public,pg_temp as $$
declare g public.borrow_grants%rowtype;v_owner_state jsonb;v_until timestamptz;
begin
 select * into g from public.borrow_grants where id=p_borrow_grant_id and borrower_id=p_user_id and consumed=false for update;
 if not found or g.owner_id=p_user_id or g.battle_use<>1 or g.source not in ('bourse','clan') then
  raise exception 'borrow_grant_invalid' using errcode='P0001';
 end if;
 perform public.commit_game_operation(p_user_id,p_client_request_id,p_state,p_result);
 update public.borrow_grants set consumed=true,consumed_at=now() where id=g.id and consumed=false;
 if not found then raise exception 'borrow_grant_already_consumed' using errcode='P0001'; end if;
 if g.owner_reward_essence>0 then
  select state into v_owner_state from public.profiles where id=g.owner_id for update;
  if v_owner_state is null then raise exception 'borrow_owner_profile_missing'; end if;
  v_owner_state:=jsonb_set(v_owner_state,'{essence}',to_jsonb(greatest(0,coalesce((v_owner_state->>'essence')::integer,0)+g.owner_reward_essence)),true);
  perform public.sync_game_state(g.owner_id,v_owner_state);
 end if;
 if g.listing_id is not null then
  v_until:=now()+interval '24 hours';
  update public.bourse_listings set status='active',cooldown_until=v_until where id=g.listing_id;
  insert into public.bourse_mutant_cooldowns(owner_id,mutant_id,cooldown_until) values(g.owner_id,g.mutant_id,v_until)
  on conflict(owner_id,mutant_id) do update set cooldown_until=excluded.cooldown_until;
 end if;
 if g.source='clan' and g.clan_id is not null then
  update public.clan_members set contribution=contribution+1 where clan_id=g.clan_id and user_id=g.owner_id;
  update public.clans set score=score+1 where id=g.clan_id;
 end if;
end;$$;
revoke all on function public.commit_game_operation_with_borrow(uuid,text,jsonb,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.commit_game_operation_with_borrow(uuid,text,jsonb,jsonb,uuid) to service_role;
