drop policy if exists clan_members_same_clan_read on public.clan_members;
create policy clan_members_owner_read on public.clan_members for select to authenticated using((select auth.uid())=user_id);
