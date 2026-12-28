create extension if not exists pgcrypto;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default 'Mutant',
 created_at timestamptz not null default now()
);
create table public.account_identities (
 id uuid primary key default gen_random_uuid(),
 provider text not null check (provider in ('guest','playgama','yandex','telegram')),
 external_id text not null,
 user_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 unique(provider,external_id), unique(provider,user_id)
);
create table public.resources (
 user_id uuid primary key references auth.users(id) on delete cascade,
 essence bigint not null default 0 check (essence >= 0),
 gene_fragments jsonb not null default '{}'::jsonb,
 dna_jars bigint not null default 0 check (dna_jars >= 0),
 boosters bigint not null default 0 check (boosters >= 0),
 updated_at timestamptz not null default now()
);
create table public.mutants (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 species_id text not null, class text not null,
 rarity text not null check (rarity in ('Common','Uncommon','Rare','Epic','Legendary','Mythic')),
 level integer not null default 1 check (level >= 1),
 xp bigint not null default 0 check (xp >= 0),
 genes jsonb not null default '[null,null,null]'::jsonb,
 talents jsonb not null default '[]'::jsonb,
 locked boolean not null default false,
 created_at timestamptz not null default now()
);
create index mutants_user_idx on public.mutants(user_id);
create table public.board (
 user_id uuid primary key references auth.users(id) on delete cascade,
 cells jsonb not null default '[null,null,null,null,null,null,null,null,null]'::jsonb,
 updated_at timestamptz not null default now()
);
create table public.buffer (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 item jsonb not null, created_at timestamptz not null default now()
);
create index buffer_user_idx on public.buffer(user_id,created_at);
create table public.battles (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 mode text not null check (mode in ('normal','elite','boss','clanBoss','arena')),
 seed text not null, result jsonb not null, log jsonb not null default '[]'::jsonb,
 created_at timestamptz not null default now()
);
create index battles_user_idx on public.battles(user_id,created_at desc);
create table public.operations (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 client_request_id text not null, kind text not null,
 payload jsonb not null default '{}'::jsonb, result jsonb not null,
 created_at timestamptz not null default now(),
 unique(user_id,client_request_id)
);
create table public.leaderboard (
 user_id uuid primary key references auth.users(id) on delete cascade,
 score bigint not null default 0, updated_at timestamptz not null default now()
);
create table public.seasons (
 id uuid primary key default gen_random_uuid(), name text not null,
 starts_at timestamptz, ends_at timestamptz, active boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.clans (
 id uuid primary key default gen_random_uuid(), name text not null unique,
 owner_id uuid references auth.users(id) on delete set null, created_at timestamptz not null default now()
);
create table public.clan_members (
 clan_id uuid not null references public.clans(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'member' check (role in ('owner','officer','member')),
 joined_at timestamptz not null default now(), primary key(clan_id,user_id), unique(user_id)
);

create function public.handle_new_mutants_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 insert into public.profiles(id,display_name) values(new.id,coalesce(new.raw_user_meta_data->>'display_name','Mutant')) on conflict do nothing;
 insert into public.resources(user_id) values(new.id) on conflict do nothing;
 insert into public.board(user_id) values(new.id) on conflict do nothing;
 insert into public.leaderboard(user_id) values(new.id) on conflict do nothing;
 insert into public.account_identities(provider,external_id,user_id) values('guest',new.id::text,new.id) on conflict do nothing;
 return new;
end; $$;
revoke all on function public.handle_new_mutants_user() from public, anon, authenticated;
create trigger on_auth_user_created_mutants after insert on auth.users
 for each row execute procedure public.handle_new_mutants_user();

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

create policy profiles_select_own on public.profiles for select to authenticated using ((select auth.uid())=id);
create policy profiles_update_own on public.profiles for update to authenticated using ((select auth.uid())=id) with check ((select auth.uid())=id);
create policy identities_select_own on public.account_identities for select to authenticated using ((select auth.uid())=user_id);
create policy resources_select_own on public.resources for select to authenticated using ((select auth.uid())=user_id);
create policy mutants_select_own on public.mutants for select to authenticated using ((select auth.uid())=user_id);
create policy board_select_own on public.board for select to authenticated using ((select auth.uid())=user_id);
create policy buffer_select_own on public.buffer for select to authenticated using ((select auth.uid())=user_id);
create policy battles_select_own on public.battles for select to authenticated using ((select auth.uid())=user_id);
create policy operations_select_own on public.operations for select to authenticated using ((select auth.uid())=user_id);
create policy leaderboard_read_authenticated on public.leaderboard for select to authenticated using (true);
create policy seasons_read_authenticated on public.seasons for select to authenticated using (true);
create policy clans_read_authenticated on public.clans for select to authenticated using (true);
create policy clan_members_read_authenticated on public.clan_members for select to authenticated using (true);

revoke all on public.profiles,public.account_identities,public.resources,public.mutants,public.board,public.buffer,public.battles,public.operations,public.leaderboard,public.seasons,public.clans,public.clan_members from anon;
grant select,update on public.profiles to authenticated;
grant select on public.account_identities,public.resources,public.mutants,public.board,public.buffer,public.battles,public.operations,public.leaderboard,public.seasons,public.clans,public.clan_members to authenticated;
