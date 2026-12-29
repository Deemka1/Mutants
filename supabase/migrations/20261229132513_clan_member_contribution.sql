alter table public.clan_members add column if not exists contribution bigint not null default 0 check(contribution>=0);
