# Supabase server foundation

Project: `hgehrokyassjsekxoazc` (EU North / Stockholm).

## Database
The initial schema is deployed:
- profiles, account_identities, resources, mutants, board, buffer
- battles, operations (unique user_id + client_request_id), leaderboard
- seasons, clans, clan_members (schema only)

RLS is enabled on every table. Client roles can read only their own player data; leaderboard/season/clan catalog reads are authenticated. All writes to gameplay state are reserved for Edge Functions using the service role. The auth trigger creates profile/resources/board/leaderboard rows and a guest identity. Its execute privilege is revoked from API roles.

## GitHub Actions secrets
Set these repository secrets to the new MUTANTS project:
- VITE_SUPABASE_URL = https://hgehrokyassjsekxoazc.supabase.co
- VITE_SUPABASE_ANON_KEY = the project's legacy anon key or publishable key
- SUPABASE_PROJECT_REF = hgehrokyassjsekxoazc
- SUPABASE_DB_PASSWORD = database password for this project
- SUPABASE_ACCESS_TOKEN = Supabase personal access token

Never add the database password, access token, or service-role key to client code.

## Status
Database schema is live and verified. Edge command functions and client command routing are the next implementation layer; do not enable `VITE_USE_SERVER=true` until those are deployed and smoke-tested.
