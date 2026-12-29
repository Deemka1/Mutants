-- MUTANTS TZ5: clans, clan boss, bourse and one-battle borrowing.
alter table public.clans add column if not exists tag text;
alter table public.clans add column if not exists emblem text;
alter table public.clans add column if not exists type text not null default 'open' check(type in ('open','closed','invite'));
alter table public.clans add column if not exists leader_id uuid references auth.users(id) on delete restrict;
alter table public.clans add column if not exists score bigint not null default 0 check(score>=0);
alter table public.clans add column if not exists boss_cycle_id uuid;
update public.clans set leader_id=coalesce(leader_id,owner_user_id);
alter table public.clans alter column leader_id set not null;
create unique index if not exists clans_tag_unique on public.clans(lower(tag)) where tag is not null;
alter table public.clan_members drop constraint if exists clan_members_role_check;
alter table public.clan_members add constraint clan_members_role_check check(role in ('leader','officer','member'));
create table if not exists public.clan_invites(
 id uuid primary key default gen_random_uuid(),clan_id uuid not null references public.clans(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,status text not null default 'pending' check(status in ('pending','accepted','declined','cancelled')),
 created_at timestamptz not null default now(),responded_at timestamptz,unique(clan_id,user_id,status)
);
create table if not exists public.clan_requests(
 id uuid primary key default gen_random_uuid(),clan_id uuid not null references public.clans(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,status text not null default 'pending' check(status in ('pending','accepted','declined','cancelled')),
 created_at timestamptz not null default now(),responded_at timestamptz,unique(clan_id,user_id,status)
);
create table if not exists public.clan_boss_cycles(
 id uuid primary key default gen_random_uuid(),clan_id uuid not null references public.clans(id) on delete cascade,
 starts_at timestamptz not null default now(),ends_at timestamptz not null,
 hp_total bigint not null check(hp_total>0),hp_remaining bigint not null check(hp_remaining>=0),
 phase integer not null default 1,defeated_at timestamptz,created_at timestamptz not null default now()
);
alter table public.clans add constraint clans_boss_cycle_fk foreign key(boss_cycle_id) references public.clan_boss_cycles(id) on delete set null;
create index if not exists clan_boss_cycles_active_idx on public.clan_boss_cycles(clan_id,ends_at desc);
create table if not exists public.clan_boss_attacks(
 id uuid primary key default gen_random_uuid(),cycle_id uuid not null references public.clan_boss_cycles(id) on delete cascade,
 clan_id uuid not null references public.clans(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,
 damage bigint not null check(damage>=0),seed text not null,log jsonb not null default '[]'::jsonb,
 created_at timestamptz not null default now(),client_request_id text not null,unique(user_id,client_request_id)
);
create index if not exists clan_boss_attacks_daily_idx on public.clan_boss_attacks(user_id,created_at desc);
create table if not exists public.clan_boss_contributions(
 cycle_id uuid not null references public.clan_boss_cycles(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,
 damage bigint not null default 0 check(damage>=0),updated_at timestamptz not null default now(),primary key(cycle_id,user_id)
);
create table if not exists public.clan_boss_claims(
 cycle_id uuid not null references public.clan_boss_cycles(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,
 reward_key text not null,reward jsonb not null,claimed_at timestamptz not null default now(),primary key(cycle_id,user_id,reward_key)
);
create table if not exists public.bourse_listings(
 id uuid primary key default gen_random_uuid(),owner_id uuid not null references auth.users(id) on delete cascade,
 mutant_id text not null,price integer not null check(price between 1 and 1000),
 status text not null default 'active' check(status in ('active','rented','removed')),created_at timestamptz not null default now(),
 rented_at timestamptz,cooldown_until timestamptz
);
create unique index if not exists bourse_one_active_mutant on public.bourse_listings(owner_id,mutant_id) where status in ('active','rented');
create index if not exists bourse_active_listings on public.bourse_listings(status,created_at desc);
create table if not exists public.borrow_grants(
 id uuid primary key default gen_random_uuid(),borrower_id uuid not null references auth.users(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,mutant_id text not null,
 source text not null check(source in ('bourse','clan')),battle_use integer not null default 1 check(battle_use=1),
 consumed boolean not null default false,created_at timestamptz not null default now(),
 owner_reward_essence integer not null default 0 check(owner_reward_essence>=0),
 listing_id uuid references public.bourse_listings(id) on delete set null,cycle_id uuid references public.clan_boss_cycles(id) on delete set null,clan_id uuid references public.clans(id) on delete set null,
 consumed_at timestamptz,check(owner_id<>borrower_id)
);
create index if not exists borrow_grants_borrower_idx on public.borrow_grants(borrower_id,consumed,created_at desc);
create table if not exists public.clan_borrow_requests(
 id uuid primary key default gen_random_uuid(),clan_id uuid not null references public.clans(id) on delete cascade,
 borrower_id uuid not null references auth.users(id) on delete cascade,owner_id uuid not null references auth.users(id) on delete cascade,
 mutant_id text not null,status text not null default 'pending' check(status in ('pending','approved','declined','expired')),
 created_at timestamptz not null default now(),resolved_at timestamptz,grant_id uuid references public.borrow_grants(id) on delete set null,
 check(owner_id<>borrower_id)
);
create table if not exists public.social_operations(
 user_id uuid not null references auth.users(id) on delete cascade,client_request_id text not null,
 command text not null,status text not null default 'processing' check(status in ('processing','completed','failed')),
 result jsonb,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 primary key(user_id,client_request_id)
);
create table if not exists public.bourse_mutant_cooldowns(
 owner_id uuid not null references auth.users(id) on delete cascade,mutant_id text not null,
 cooldown_until timestamptz not null,primary key(owner_id,mutant_id)
);
create table if not exists public.borrow_daily_limits(
 borrower_id uuid not null references auth.users(id) on delete cascade,day date not null,
 bourse_count integer not null default 0,clan_count integer not null default 0,primary key(borrower_id,day)
);
alter table public.clans enable row level security;
alter table public.clan_members enable row level security;
alter table public.clan_invites enable row level security;
alter table public.clan_requests enable row level security;
alter table public.clan_boss_cycles enable row level security;
alter table public.clan_boss_attacks enable row level security;
alter table public.clan_boss_contributions enable row level security;
alter table public.clan_boss_claims enable row level security;
alter table public.bourse_listings enable row level security;
alter table public.borrow_grants enable row level security;
alter table public.clan_borrow_requests enable row level security;
alter table public.social_operations enable row level security;
alter table public.bourse_mutant_cooldowns enable row level security;
alter table public.borrow_daily_limits enable row level security;
drop policy if exists clans_owner_select on public.clans;
create policy clans_member_read on public.clans for select to authenticated using(exists(select 1 from public.clan_members m where m.clan_id=id and m.user_id=(select auth.uid())));
drop policy if exists clan_members_owner_select on public.clan_members;
create policy clan_members_same_clan_read on public.clan_members for select to authenticated using(exists(select 1 from public.clan_members mine where mine.clan_id=clan_members.clan_id and mine.user_id=(select auth.uid())));
create policy clan_invites_participant_read on public.clan_invites for select to authenticated using(user_id=(select auth.uid()) or exists(select 1 from public.clan_members m where m.clan_id=clan_invites.clan_id and m.user_id=(select auth.uid())));
create policy clan_requests_participant_read on public.clan_requests for select to authenticated using(user_id=(select auth.uid()) or exists(select 1 from public.clan_members m where m.clan_id=clan_requests.clan_id and m.user_id=(select auth.uid())));
create policy clan_boss_cycle_member_read on public.clan_boss_cycles for select to authenticated using(exists(select 1 from public.clan_members m where m.clan_id=clan_boss_cycles.clan_id and m.user_id=(select auth.uid())));
create policy clan_boss_attack_member_read on public.clan_boss_attacks for select to authenticated using(user_id=(select auth.uid()) or exists(select 1 from public.clan_members m where m.clan_id=clan_boss_attacks.clan_id and m.user_id=(select auth.uid())));
create policy clan_boss_contribution_member_read on public.clan_boss_contributions for select to authenticated using(user_id=(select auth.uid()) or exists(select 1 from public.clan_boss_cycles c join public.clan_members m on m.clan_id=c.clan_id where c.id=cycle_id and m.user_id=(select auth.uid())));
create policy clan_boss_claim_owner_read on public.clan_boss_claims for select to authenticated using(user_id=(select auth.uid()));
create policy bourse_listing_read on public.bourse_listings for select to authenticated using(status='active' or owner_id=(select auth.uid()));
create policy borrow_grant_participant_read on public.borrow_grants for select to authenticated using(borrower_id=(select auth.uid()) or owner_id=(select auth.uid()));
create policy clan_borrow_participant_read on public.clan_borrow_requests for select to authenticated using(borrower_id=(select auth.uid()) or owner_id=(select auth.uid()) or exists(select 1 from public.clan_members m where m.clan_id=clan_borrow_requests.clan_id and m.user_id=(select auth.uid())));
revoke all on public.clans,public.clan_members,public.clan_invites,public.clan_requests,public.clan_boss_cycles,public.clan_boss_attacks,public.clan_boss_contributions,public.clan_boss_claims,public.bourse_listings,public.borrow_grants,public.clan_borrow_requests,public.social_operations,public.bourse_mutant_cooldowns,public.borrow_daily_limits from anon,authenticated;
grant select on public.clans,public.clan_members,public.clan_invites,public.clan_requests,public.clan_boss_cycles,public.clan_boss_attacks,public.clan_boss_contributions,public.clan_boss_claims,public.bourse_listings,public.borrow_grants,public.clan_borrow_requests to authenticated;
