
-- Test the real rollover routine inside a rollback-only subtransaction.
create or replace function public.test_arena_season_rollover()
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_old uuid;v_new uuid;v_result jsonb;
begin
 select id into v_old from public.seasons where active=true for update;
 if v_old is null then raise exception 'arena_active_season_missing'; end if;
 begin
  update public.seasons set ends_at=now()-interval '1 minute' where id=v_old;
  v_result:=public.rollover_arena_season();
  if coalesce((v_result->>'rolled_over')::boolean,false)=false then raise exception 'arena_rollover_did_not_execute'; end if;
  select id into v_new from public.seasons where active=true and id<>v_old limit 1;
  if v_new is null then raise exception 'arena_rollover_did_not_open_new_season'; end if;
  raise exception 'rollback_arena_rollover_test';
 exception when others then
  if sqlerrm='rollback_arena_rollover_test' then
   return jsonb_build_object('tested',true,'rolled_over',true,'rolled_back',true,'old_season',v_old,'new_season',v_new);
  end if;
  raise;
 end;
end; $$;
revoke all on function public.test_arena_season_rollover() from public,anon,authenticated;
grant execute on function public.test_arena_season_rollover() to service_role;
