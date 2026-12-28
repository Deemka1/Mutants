# MUTANTS

Vertical playable slice for Merge + RPG / Auto-battler. Monorepo: apps/client (Phaser 3 + Vite + TypeScript), packages/core (pure TypeScript).

## Requirements
- Node.js 20+
- npm 10+

## Local development
~~~sh
npm install
npm run dev
~~~
Vite serves the client at http://localhost:5173. By default VITE_USE_SERVER=false: the existing MockAdapter/local-save mode works without Supabase.

## Tests and build
~~~sh
npm test
npm run build
npm run typecheck
npm run e2e
~~~

## Production server mode
Production server mode is controlled by VITE_USE_SERVER=true and uses the dedicated Supabase project documented in docs/SUPABASE.md. Supabase owns identity, inventory, merge, lab, battle results and rewards. The client only renders returned state/log. Do not enable the flag until the server command set and client NetClient are fully deployed and verified.

## Structure
- apps/client — Phaser UI, RU/EN, platform adapters, network client.
- packages/core — deterministic game rules shared by local mode and server.
- supabase/migrations — ordered schema/RLS migrations.
- supabase/functions — authoritative command endpoints.
- docs/ARCHITECTURE.md, docs/DECISIONS.md, docs/adr — architecture and decisions.

Production URL: https://mutants.pages.dev
