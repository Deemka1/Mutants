-- Serialize shared clan-boss HP, daily attacks and one-use grant consumption.
create or replace function public.commit_clan_boss_attack(
 p_user_id uuid,p_clan_id uuid,p_cycle_id uuid,p_expected_hp bigint,p_damage bigint,p_phase integer,
 p_seed text,p_log jsonb,p_client_request_id text,p_borrow_grant_id uuid default null
) returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare c public.clan_boss_cycles%rowtype;g public.borrow_grants%rowtype;v_count integer;v_hp bigint;v_my_damage bigint;v_until timestamptz;v_owner_state jsonb;
begin
 if not exists(select 1 from public.clan_members where clan_id=p_clan_id and user_id=p_user_id) then raise exception 'clan_membership_required'; end if;
 select * into c from public.clan_boss_cycles where id=p_cycle_id and clan_id=p_clan_id for update;
 if not found then raise exception 'clan_boss_cycle_missing'; end if;
 if c.hp_remaining<=0 then raise exception 'clan_boss_defeated'; end if;
 if c.hp_remaining<>p_expected_hp then raise exception 'clan_boss_hp_conflict'; end if;
 select count(*) into v_count from public.clan_boss_attacks where cycle_id=p_cycle_id and user_id=p_user_id and created_at>=date_trunc('day',now());
 if v_count>=3 then raise exception 'clan_boss_daily_limit'; end if;
 if p_borrow_grant_id is not null then
  select * into g from public.borrow_grants where id=p_borrow_grant_id and borrower_id=p_user_id and consumed=false for update;
  if not found or g.owner_id=p_user_id or g.battle_use<>1 or g.source not in ('bourse','clan') then raise exception 'borrow_grant_invalid'; end if;
  if g.source='clan' and g.clan_id is distinct from p_clan_id then raise exception 'borrow_source_not_allowed'; end if;
 end if;
 v_hp:=greatest(0,c.hp_remaining-least(c.hp_remaining,greatest(1,p_damage)));
 insert into public.clan_boss_attacks(cycle_id,clan_id,user_id,damage,seed,log,client_request_id)
 values(p_cycle_id,p_clan_id,p_user_id,least(c.hp_remaining,greatest(1,p_damage)),p_seed,p_log,p_client_request_id);
 update public.clan_boss_cycles set hp_remaining=v_hp,phase=p_phase,defeated_at=case when v_hp=0 then now() else null end where id=p_cycle_id;
 insert into public.clan_boss_contributions(cycle_id,user_id,damage,updated_at)
 values(p_cycle_id,p_user_id,least(c.hp_remaining,greatest(1,p_damage)),now())
 on conflict(cycle_id,user_id) do update set damage=clan_boss_contributions.damage+excluded.damage,updated_at=now();
 update public.clan_members set contribution=contribution+least(c.hp_remaining,greatest(1,p_damage)) where clan_id=p_clan_id and user_id=p_user_id;
 update public.clans set score=score+least(c.hp_remaining,greatest(1,p_damage)) where id=p_clan_id;
 select damage into v_my_damage from public.clan_boss_contributions where cycle_id=p_cycle_id and user_id=p_user_id;
 if p_borrow_grant_id is not null then
  update public.borrow_grants set consumed=true,consumed_at=now() where id=g.id and consumed=false;
  if not found then raise exception 'borrow_grant_already_consumed'; end if;
  if g.owner_reward_essence>0 then
   select state into v_owner_state from public.profiles where id=g.owner_id for update;
   if v_owner_state is null then raise exception 'borrow_owner_profile_missing'; end if;
   v_owner_state:=jsonb_set(v_owner_state,'{essence}',to_jsonb(greatest(0,coalesce((v_owner_state->>'essence')::integer,0)+g.owner_reward_essence)),true);
   perform public.sync_game_state(g.owner_id,v_owner_state);
  end if;
  v_until:=now()+interval '24 hours';
  insert into public.bourse_mutant_cooldowns(owner_id,mutant_id,cooldown_until) values(g.owner_id,g.mutant_id,v_until)
  on conflict(owner_id,mutant_id) do update set cooldown_until=excluded.cooldown_until;
  if g.listing_id is not null then update public.bourse_listings set status='active',cooldown_until=v_until where id=g.listing_id; end if;
  if g.source='clan' and g.clan_id is not null then
   update public.clan_members set contribution=contribution+1 where clan_id=g.clan_id and user_id=g.owner_id;
   update public.clans set score=score+1 where id=g.clan_id;
  end if;
 end if;
 return jsonb_build_object('hp_remaining',v_hp,'phase',p_phase,'defeated',v_hp=0,'contribution',v_my_damage);
end;$$;
revoke all on function public.commit_clan_boss_attack(uuid,uuid,uuid,bigint,bigint,integer,text,jsonb,text,uuid) from public,anon,authenticated;
grant execute on function public.commit_clan_boss_attack(uuid,uuid,uuid,bigint,bigint,integer,text,jsonb,text,uuid) to service_role;
