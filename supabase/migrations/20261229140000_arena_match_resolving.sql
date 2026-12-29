alter table public.arena_matches drop constraint if exists arena_matches_status_check;
alter table public.arena_matches add constraint arena_matches_status_check check(status in ('pending','resolving','completed','expired'));
