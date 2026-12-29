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
D-028: critical gameplay commands execute on Edge Functions. Client-provided user ids, rewards, battle results and random seeds are not trusted. Squad changes, mutant locks, booster acceleration and talent selection are also server commands. Selected talents live in the canonical JSONB profile snapshot and mirrored `mutants.data`, so no extra migration is needed. The onboarding claim is one-time. The current MVP reward is 100 essence + 1 XP booster; the server applies it to canonical state and records it in quest_claims in the same database transaction.

## GitHub Actions secrets
VITE_SUPABASE_URL = project API URL.
VITE_SUPABASE_ANON_KEY = public anon/publishable key (safe for browser use with RLS).
SUPABASE_PROJECT_REF = scwajxfngntwdybeexrz.
SUPABASE_DB_PASSWORD = database password for the dedicated MUTANTS project.
SUPABASE_ACCESS_TOKEN = Supabase Personal Access Token scoped to the MUTANTS organization/project.
Cloudflare secrets are independent and are not modified by the Supabase workflow.

## CI deployment
On pushes to main, GitHub Actions installs Supabase CLI, enables anonymous sign-ins through the Supabase Management API, links only SUPABASE_PROJECT_REF from MUTANTS secrets, deploys the 12 cmd-* Edge Functions with JWT verification enabled, and applies pending migrations with supabase db push. The production build injects VITE_USE_SERVER=true plus the project URL and publishable anon key. A live server-acceptance script creates an isolated anonymous test account and exercises state persistence, idempotency, ownership rejection, battle/leaderboard writes, merge/buffer/lab, disassembly, shop and one-time quest rewards. The separate Playwright smoke test uses VITE_USE_SERVER=false to confirm offline development and RU/EN UI switching. Cloudflare Pages deploy, HTTP verification and a production Playwright browser smoke (anonymous session, server hydration, canvas and RU/EN toggle) run last. A green run means all listed automated checks passed; it does not certify unimplemented clan/season gameplay.
Never paste database passwords, access tokens or service-role keys into source files or chat.
