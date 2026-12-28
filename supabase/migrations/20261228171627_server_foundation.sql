-- MUTANTS server foundation. Player-owned rows are scoped by auth.uid().
create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 state jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.account_identities (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 provider text not null check (provider in ('guest','playgama','yandex','telegram')), provider_user_id text,
 created_at timestamptz not null default now(), unique(user_id,provider), unique(provider,provider_user_id)
);
create table if not exists public.resources (
 user_id uuid primary key references auth.users(id) on delete cascade,
 dna_jars integer not null default 0 check(dna_jars>=0), essence integer not null default 0 check(essence>=0),
 gene_fragments integer not null default 0 check(gene_fragments>=0), boosters integer not null default 0 check(boosters>=0),
 updated_at timestamptz not null default now()
);
create table if not exists public.mutants (
 user_id uuid not null references auth.users(id) on delete cascade, mutant_id text not null, data jsonb not null,
 updated_at timestamptz not null default now(), primary key(user_id,mutant_id)
);
create table if not exists public.board (
 user_id uuid not null references auth.users(id) on delete cascade, cell_index integer not null check(cell_index between 0 and 8),
 item jsonb not null, updated_at timestamptz not null default now(), primary key(user_id,cell_index)
);
create table if not exists public.buffer (
 user_id uuid not null references auth.users(id) on delete cascade, slot_index integer not null check(slot_index>=0),
 item jsonb not null, updated_at timestamptz not null default now(), primary key(user_id,slot_index)
);
create table if not exists public.battles (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 battle_id text not null, enemy text not null, seed text not null, result jsonb not null,
 created_at timestamptz not null default now(), unique(user_id,battle_id)
);
create table if not exists public.operations (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 client_request_id text not null, command text not null, status text not null default 'processing'
 check(status in ('processing','completed','failed')), result jsonb,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(user_id,client_request_id)
);
create table if not exists public.leaderboard (
 user_id uuid primary key references auth.users(id) on delete cascade,
 score bigint not null default 0 check(score>=0), wins integer not null default 0 check(wins>=0),
 updated_at timestamptz not null default now()
);
create table if not exists public.seasons (
 id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null,
 starts_at timestamptz, ends_at timestamptz, active boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.clans (
 id uuid primary key default gen_random_uuid(), name text not null unique,
 owner_user_id uuid not null references auth.users(id) on delete restrict, created_at timestamptz not null default now()
);
create table if not exists public.clan_members (
 clan_id uuid not null references public.clans(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'member' check(role in ('leader','officer','member')), joined_at timestamptz not null default now(),
 primary key(clan_id,user_id), unique(user_id)
);
create table if not exists public.quest_claims (
 user_id uuid not null references auth.users(id) on delete cascade, quest_id text not null,
 claimed_at timestamptz not null default now(), reward jsonb not null default '{}'::jsonb, primary key(user_id,quest_id)
);
create index if not exists battles_user_created_idx on public.battles(user_id,created_at desc);
create index if not exists leaderboard_score_idx on public.leaderboard(score desc,wins desc);
create index if not exists clan_members_user_idx on public.clan_members(user_id);

create or replace function public.sync_game_state(p_user_id uuid,p_state jsonb)
returns void language plpgsql security invoker set search_path=public,pg_temp as $$
begin
 insert into public.profiles(id,state,updated_at) values(p_user_id,p_state,now())
 on conflict(id) do update set state=excluded.state,updated_at=now();
 insert into public.resources(user_id,dna_jars,essence,gene_fragments,boosters,updated_at)
 values(p_user_id,greatest(0,coalesce((p_state->>'dnaJars')::integer,0)),
 greatest(0,coalesce((p_state->>'essence')::integer,0)),greatest(0,coalesce((p_state->>'geneFragments')::integer,0)),
 greatest(0,coalesce((p_state->>'boosters')::integer,0)),now())
 on conflict(user_id) do update set dna_jars=excluded.dna_jars,essence=excluded.essence,
 gene_fragments=excluded.gene_fragments,boosters=excluded.boosters,updated_at=now();
 delete from public.board where user_id=p_user_id;
 insert into public.board(user_id,cell_index,item)
 select p_user_id,(e.ordinality-1)::integer,e.value
 from jsonb_array_elements(coalesce(p_state->'field','[]'::jsonb)) with ordinality e(value,ordinality)
 where e.value <> 'null'::jsonb;
 delete from public.buffer where user_id=p_user_id;
 insert into public.buffer(user_id,slot_index,item)
 select p_user_id,(e.ordinality-1)::integer,e.value
 from jsonb_array_elements(coalesce(p_state->'buffer','[]'::jsonb)) with ordinality e(value,ordinality);
 delete from public.mutants where user_id=p_user_id;
 insert into public.mutants(user_id,mutant_id,data)
 select p_user_id,e.value->>'id',e.value from jsonb_array_elements(coalesce(p_state->'mutants','[]'::jsonb)) e(value)
 where nullif(e.value->>'id','') is not null;
end; $$;

create or replace function public.commit_game_operation(p_user_id uuid,p_client_request_id text,p_state jsonb,p_result jsonb)
returns void language plpgsql security invoker set search_path=public,pg_temp as $$
begin
 perform 1 from public.operations where user_id=p_user_id and client_request_id=p_client_request_id and status='processing' for update;
 if not found then raise exception 'operation_not_pending' using errcode='P0001'; end if;
 perform public.sync_game_state(p_user_id,p_state);
 update public.operations set status='completed',result=p_result,updated_at=now()
 where user_id=p_user_id and client_request_id=p_client_request_id;
end; $$;

create or replace function public.initialize_game_state(p_user_id uuid,p_state jsonb)
returns void language plpgsql security invoker set search_path=public,pg_temp as $$
begin perform public.sync_game_state(p_user_id,p_state); end; $$;

revoke all on function public.sync_game_state(uuid,jsonb) from public,anon,authenticated;
revoke all on function public.commit_game_operation(uuid,text,jsonb,jsonb) from public,anon,authenticated;
revoke all on function public.initialize_game_state(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.sync_game_state(uuid,jsonb) to service_role;
grant execute on function public.commit_game_operation(uuid,text,jsonb,jsonb) to service_role;
grant execute on function public.initialize_game_state(uuid,jsonb) to service_role;

alter table public.profiles enable row level security;
alter table public.account_identities enable row level security;
alter table public.resources enable row level security;
alter table public.mutants enable row level security;
alter table public.board enable row level security;
alter table public.buffer enable row level security;
alter table public.battles enable row level security;
alter table public.operations enable row level security;
alter table public.leaderboard enable row level security;
alter table public.seasons enable row level security;
alter table public.clans enable row level security;
alter table public.clan_members enable row level security;
alter table public.quest_claims enable row level security;

create policy profiles_owner_select on public.profiles for select to authenticated using((select auth.uid())=id);
create policy identities_owner_all on public.account_identities for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy resources_owner_select on public.resources for select to authenticated using((select auth.uid())=user_id);
create policy mutants_owner_select on public.mutants for select to authenticated using((select auth.uid())=user_id);
create policy board_owner_select on public.board for select to authenticated using((select auth.uid())=user_id);
create policy buffer_owner_select on public.buffer for select to authenticated using((select auth.uid())=user_id);
create policy battles_owner_select on public.battles for select to authenticated using((select auth.uid())=user_id);
create policy operations_owner_select on public.operations for select to authenticated using((select auth.uid())=user_id);
create policy leaderboard_owner_select on public.leaderboard for select to authenticated using((select auth.uid())=user_id);
create policy clan_members_owner_select on public.clan_members for select to authenticated using((select auth.uid())=user_id);
create policy quest_claims_owner_select on public.quest_claims for select to authenticated using((select auth.uid())=user_id);
create policy clans_owner_select on public.clans for select to authenticated using((select auth.uid())=owner_user_id);
