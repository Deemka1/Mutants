
alter table public.seasons add column if not exists status text;
update public.seasons set status=case when active then 'active' else 'closed' end where status is null;
create unique index if not exists seasons_single_active_idx on public.seasons(active) where active=true;
insert into public.seasons(slug,name,starts_at,ends_at,active,status) select 'arena-season-001','Arena Season 1',now(),now()+interval '30 days',true,'active' where not exists(select 1 from public.seasons where active=true);
create table if not exists public.arena_defense(user_id uuid primary key references auth.users(id) on delete cascade,team jsonb not null check(jsonb_typeof(team)='array' and jsonb_array_length(team)=3),power integer not null check(power>0),updated_at timestamptz not null default now());
create table if not exists public.arena_state(user_id uuid primary key references auth.users(id) on delete cascade,trophies integer not null default 0 check(trophies>=0),league text not null default 'scrap',tokens integer not null default 0 check(tokens>=0),season_id uuid references public.seasons(id),wins integer not null default 0 check(wins>=0),losses integer not null default 0 check(losses>=0),updated_at timestamptz not null default now());
create table if not exists public.arena_matches(id uuid primary key default gen_random_uuid(),attacker uuid not null references auth.users(id) on delete cascade,defender uuid references auth.users(id) on delete set null,seed text not null,log jsonb not null default '[]'::jsonb,result jsonb,trophies_delta integer not null default 0,tokens_delta integer not null default 0,created_at timestamptz not null default now(),status text not null default 'pending' check(status in ('pending','completed','expired')),is_bot boolean not null default false,season_id uuid references public.seasons(id),client_request_id text,unique(attacker,client_request_id));
create table if not exists public.arena_leaderboard(user_id uuid not null references auth.users(id) on delete cascade,season_id uuid not null references public.seasons(id) on delete cascade,trophies integer not null default 0,wins integer not null default 0,power integer not null default 0,updated_at timestamptz not null default now(),primary key(user_id,season_id));
create table if not exists public.arena_season_results(user_id uuid not null references auth.users(id) on delete cascade,season_id uuid not null references public.seasons(id) on delete cascade,trophies integer not null,place integer not null,reward jsonb not null default '{}'::jsonb,primary key(user_id,season_id));
create table if not exists public.arena_season_claims(user_id uuid not null references auth.users(id) on delete cascade,season_id uuid not null references public.seasons(id) on delete cascade,claimed_at timestamptz not null default now(),reward jsonb not null,primary key(user_id,season_id));
create index if not exists arena_state_match_idx on public.arena_state(season_id,trophies desc);
create index if not exists arena_leaderboard_rank_idx on public.arena_leaderboard(season_id,trophies desc,wins desc);
alter table public.arena_defense enable row level security;alter table public.arena_state enable row level security;alter table public.arena_matches enable row level security;alter table public.arena_leaderboard enable row level security;alter table public.arena_season_results enable row level security;alter table public.arena_season_claims enable row level security;
create policy arena_defense_owner_read on public.arena_defense for select to authenticated using((select auth.uid())=user_id);
create policy arena_state_owner_read on public.arena_state for select to authenticated using((select auth.uid())=user_id);
create policy arena_matches_participant_read on public.arena_matches for select to authenticated using((select auth.uid())=attacker or (select auth.uid())=defender);
create policy arena_leaderboard_read on public.arena_leaderboard for select to authenticated using(true);
create policy arena_season_results_owner_read on public.arena_season_results for select to authenticated using((select auth.uid())=user_id);
create policy arena_season_claims_owner_read on public.arena_season_claims for select to authenticated using((select auth.uid())=user_id);
revoke all on public.arena_defense,public.arena_state,public.arena_matches,public.arena_leaderboard,public.arena_season_results,public.arena_season_claims from anon,authenticated;
grant select on public.arena_defense,public.arena_state,public.arena_matches,public.arena_leaderboard,public.arena_season_results,public.arena_season_claims to authenticated;
create or replace function public.rollover_arena_season() returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_old public.seasons%rowtype;v_new uuid;v_count integer;
begin
 perform pg_advisory_xact_lock(hashtext('mutants-arena-season-rollover'));
 select * into v_old from public.seasons where active=true and ends_at<=now() order by starts_at desc limit 1 for update;
 if not found then return jsonb_build_object('rolled_over',false,'reason','season_not_due');end if;
 insert into public.arena_season_results(user_id,season_id,trophies,place,reward)
 select q.user_id,v_old.id,q.trophies,q.place,case when q.place=1 then '{"tokens":500,"essence":250}'::jsonb when q.place<=10 then '{"tokens":300,"essence":150}'::jsonb when q.place<=100 then '{"tokens":180,"essence":80}'::jsonb else '{"tokens":80,"essence":25}'::jsonb end
 from(select user_id,trophies,row_number() over(order by trophies desc,wins desc,updated_at asc) place from public.arena_state where season_id=v_old.id) q
 on conflict(user_id,season_id) do nothing;
 get diagnostics v_count=row_count;
 update public.seasons set active=false,status='closed',ends_at=now() where id=v_old.id;
 insert into public.seasons(slug,name,starts_at,ends_at,active,status) values('arena-'||to_char(now(),'YYYYMMDDHH24MISS'),'Arena '||to_char(now(),'YYYY-MM-DD'),now(),now()+interval '30 days',true,'active') returning id into v_new;
 update public.arena_state set trophies=floor(trophies*0.6)::integer,league=case when floor(trophies*0.6)>=1800 then 'platinum' when floor(trophies*0.6)>=1100 then 'gold' when floor(trophies*0.6)>=600 then 'silver' when floor(trophies*0.6)>=250 then 'bronze' else 'scrap' end,season_id=v_new,wins=0,losses=0,updated_at=now();
 insert into public.arena_leaderboard(user_id,season_id,trophies,wins,power) select s.user_id,v_new,s.trophies,0,coalesce(d.power,0) from public.arena_state s left join public.arena_defense d on d.user_id=s.user_id on conflict(user_id,season_id) do update set trophies=excluded.trophies,wins=0,power=excluded.power,updated_at=now();
 return jsonb_build_object('rolled_over',true,'closed_season',v_old.id,'new_season',v_new,'snapshots',v_count);
end;$$;
revoke all on function public.rollover_arena_season() from public,anon,authenticated;grant execute on function public.rollover_arena_season() to service_role;

alter table public.arena_matches drop constraint if exists arena_matches_status_check;
alter table public.arena_matches add constraint arena_matches_status_check check(status in ('pending','resolving','completed','expired'));
