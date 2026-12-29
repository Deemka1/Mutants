
-- Limit the season reset to rows belonging to the season being closed.
-- Explicit WHERE also prevents accidental unbounded UPDATEs.
create or replace function public.rollover_arena_season()
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_old public.seasons%rowtype;v_new uuid;v_count integer;
begin
 perform pg_advisory_xact_lock(hashtext('mutants-arena-season-rollover'));
 select * into v_old from public.seasons where active=true and ends_at<=now() order by starts_at desc limit 1 for update;
 if not found then return jsonb_build_object('rolled_over',false,'reason','season_not_due');end if;
 insert into public.arena_season_results(user_id,season_id,trophies,place,reward)
 select q.user_id,v_old.id,q.trophies,q.place,
  case when q.place=1 then '{"tokens":500,"essence":250}'::jsonb
       when q.place<=10 then '{"tokens":300,"essence":150}'::jsonb
       when q.place<=100 then '{"tokens":180,"essence":80}'::jsonb
       else '{"tokens":80,"essence":25}'::jsonb end
 from(select user_id,trophies,row_number() over(order by trophies desc,wins desc,updated_at asc) place
      from public.arena_state where season_id=v_old.id) q
 on conflict(user_id,season_id) do nothing;
 get diagnostics v_count=row_count;
 update public.seasons set active=false,status='closed',ends_at=now() where id=v_old.id;
 insert into public.seasons(slug,name,starts_at,ends_at,active,status)
 values('arena-'||to_char(now(),'YYYYMMDDHH24MISS'),'Arena '||to_char(now(),'YYYY-MM-DD'),now(),now()+interval '30 days',true,'active')
 returning id into v_new;
 update public.arena_state set trophies=floor(trophies*0.6)::integer,
  league=case when floor(trophies*0.6)>=1800 then 'platinum' when floor(trophies*0.6)>=1100 then 'gold'
   when floor(trophies*0.6)>=600 then 'silver' when floor(trophies*0.6)>=250 then 'bronze' else 'scrap' end,
  season_id=v_new,wins=0,losses=0,updated_at=now()
 where season_id=v_old.id;
 insert into public.arena_leaderboard(user_id,season_id,trophies,wins,power)
 select s.user_id,v_new,s.trophies,0,coalesce(d.power,0) from public.arena_state s
 left join public.arena_defense d on d.user_id=s.user_id where s.season_id=v_new
 on conflict(user_id,season_id) do update set trophies=excluded.trophies,wins=0,power=excluded.power,updated_at=now();
 return jsonb_build_object('rolled_over',true,'closed_season',v_old.id,'new_season',v_new,'snapshots',v_count);
end;$$;
