# MUTANTS — Supabase

## Project boundary
Dedicated Supabase organization/account Mutants; project mutants; EU North (Stockholm); ref scwajxfngntwdybeexrz. Separate from SLOT and «карта дня». Do not use the older MUTANTS project or Primary account.
Project URL: https://scwajxfngntwdybeexrz.supabase.co

## Authentication
D-026: first launch uses Supabase Anonymous Auth. The client persists the supabase-js session. account_identities records provider guest; Playgama/Yandex/Telegram identities may be linked later.
Anonymous sign-ins must be enabled in Supabase Auth settings. Anonymous users carry the authenticated Postgres role, so RLS always checks auth.uid() against the row owner.

## Data and authority
profiles.state is the canonical snapshot; resources, mutants, board and buffer are synchronized normalized mirrors. RLS is enabled on player data. Client roles receive read-only access to their own rows. Edge Functions validate caller JWT with auth.getUser(), derive ownership only from that identity, then use service role.
D-027: client_request_id is unique per user in operations. Completed duplicates return the stored result; in-flight duplicates are rejected. State and operation result commit together through commit_game_operation.
D-028: critical gameplay commands execute on Edge Functions. Client-provided user ids, rewards, battle results and random seeds are not trusted. Squad changes, mutant locks and booster acceleration are also server commands. The onboarding claim is one-time; its reward object remains empty until quest reward values are defined in the game data.

## GitHub Actions secrets
VITE_SUPABASE_URL = project API URL.
VITE_SUPABASE_ANON_KEY = public anon/publishable key (safe for browser use with RLS).
SUPABASE_PROJECT_REF = scwajxfngntwdybeexrz.
SUPABASE_DB_PASSWORD = database password for the dedicated MUTANTS project.
SUPABASE_ACCESS_TOKEN = Supabase Personal Access Token scoped to the MUTANTS organization/project.
Cloudflare secrets are independent and are not modified by the Supabase workflow.

## CI deployment
On pushes to main, GitHub Actions installs Supabase CLI, links only the project ref from MUTANTS secrets, applies supabase/migrations with supabase db push, deploys the cmd-* Edge Functions, then applies pending migrations with supabase db push. The production client build uses VITE_USE_SERVER=true; local smoke tests use the default offline mode. Tests, browser smoke, Cloudflare Pages deployment and production URL verification remain in the same workflow.
Never paste database passwords, access tokens or service-role keys into source files or chat.
