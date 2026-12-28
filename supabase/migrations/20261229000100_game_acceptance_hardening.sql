-- Harden player table grants and make battle/quest side effects atomic with the operation.
revoke all privileges on table
  public.profiles, public.account_identities, public.resources, public.mutants,
  public.board, public.buffer, public.battles, public.operations, public.leaderboard,
  public.seasons, public.clans, public.clan_members, public.quest_claims
from anon, authenticated;

grant select on table
  public.profiles, public.account_identities, public.resources, public.mutants,
  public.board, public.buffer, public.battles, public.operations, public.leaderboard,
  public.seasons, public.clans, public.clan_members, public.quest_claims
to authenticated;

create or replace function public.commit_game_operation(
  p_user_id uuid,
  p_client_request_id text,
  p_state jsonb,
  p_result jsonb
)
returns void
language plpgsql
security invoker
set search_path=public,pg_temp
as $$
declare
  v_command text;
  v_enemy text;
  v_seed text;
  v_battle jsonb;
  v_quest_id text;
  v_reward jsonb;
  v_wins integer;
begin
  select command into v_command
  from public.operations
  where user_id=p_user_id
    and client_request_id=p_client_request_id
    and status='processing'
  for update;

  if not found then
    raise exception 'operation_not_pending' using errcode='P0001';
  end if;

  perform public.sync_game_state(p_user_id,p_state);

  update public.operations
  set status='completed',result=p_result,updated_at=now()
  where user_id=p_user_id and client_request_id=p_client_request_id;

  if v_command='cmd-battle' then
    v_enemy := p_result #>> '{result,enemy}';
    v_seed := p_result #>> '{result,seed}';
    v_battle := p_result #> '{result,battle}';
    if v_enemy is null or v_seed is null or v_battle is null then
      raise exception 'battle_result_missing' using errcode='P0001';
    end if;
    insert into public.battles(user_id,battle_id,enemy,seed,result)
    values(p_user_id,p_client_request_id,v_enemy,v_seed,v_battle)
    on conflict(user_id,battle_id) do nothing;

    v_wins := greatest(0,coalesce((p_state->>'battleWins')::integer,0));
    insert into public.leaderboard(user_id,score,wins,updated_at)
    values(p_user_id,v_wins,v_wins,now())
    on conflict(user_id) do update
      set score=greatest(public.leaderboard.score,excluded.score),
          wins=greatest(public.leaderboard.wins,excluded.wins),
          updated_at=now();
  elsif v_command='cmd-claim-quest' then
    v_quest_id := p_result #>> '{result,quest_id}';
    v_reward := p_result #> '{result,reward}';
    if v_quest_id is null or v_reward is null or v_reward='{}'::jsonb then
      raise exception 'quest_reward_missing' using errcode='P0001';
    end if;
    insert into public.quest_claims(user_id,quest_id,reward)
    values(p_user_id,v_quest_id,v_reward)
    on conflict(user_id,quest_id) do nothing;
  end if;
end;
$$;

revoke all on function public.commit_game_operation(uuid,text,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.commit_game_operation(uuid,text,jsonb,jsonb) to service_role;
