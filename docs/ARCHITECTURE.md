# MUTANTS — architecture

## Layers
- apps/client: Vite + TypeScript + Phaser 3. UI, local presentation state, responsive canvas and i18n.
- packages/core: pure deterministic TypeScript game rules; no Phaser, DOM or platform SDK dependency.
- apps/client/src/platform: MockAdapter for offline development and BridgeAdapter for Playgama.
- supabase/migrations and supabase/functions: server schema, RLS and authoritative commands.

## Modes
- Development: VITE_USE_SERVER=false; MockAdapter/local persistence; no Supabase required.
- Production: VITE_USE_SERVER=true; anonymous Supabase identity, server-loaded progress and Edge Function commands. Local state is a rendering cache only.

## Server flow
Client obtains an access token from supabase-js and sends it with unique client_request_id. Edge Functions call Auth getUser(), derive owner exclusively from validated JWT, reserve the idempotency record, load canonical state, apply shared core rules, and commit state plus operation result. Client-supplied user ids, random seeds, rewards and battle results are ignored.
Normalized child tables are synchronized from canonical profiles.state. RLS restricts direct client reads to the authenticated owner; clients cannot write gameplay state.
