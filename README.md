# MUTANTS

Вертикальный играбельный срез Merge + RPG / Auto-battler. Монорепозиторий: `apps/client` (Phaser 3 + Vite + TypeScript), `packages/core` (чистый TypeScript).

## Требования

- Node.js 20+
- npm 10+

## Локальный запуск

```bash
npm install
npm run dev
```

Vite откроет клиент по адресу `http://localhost:5173`.

## Тесты и сборка

```bash
npm test
npm run build
npm run typecheck
npm run e2e
```

## Supabase server foundation

База MUTANTS создана в EU North. Схема и RLS применены; подробности и необходимые GitHub secrets — в [`docs/SUPABASE.md`](docs/SUPABASE.md). Пока Edge Functions и клиентская маршрутизация команд не готовы, `VITE_USE_SERVER=false` и локальный игровой режим остаётся включённым. Не включать серверный режим до завершения ТЗ №2.

## Структура

- `apps/client` — Phaser UI, RU/EN, platform adapters.
- `packages/core` — детерминированное игровое ядро и Vitest.
- `supabase/migrations` — миграции серверной схемы; `supabase/functions` — Edge Functions (в процессе ТЗ №2).
- `docs/ARCHITECTURE.md`, `docs/adr` — архитектура и ADR.

В dev используется `MockAdapter`. В production выбирается `BridgeAdapter` (Playgama Bridge v2). SDK инициализируется до запуска Phaser; сохранение в production идёт через Bridge Storage, `game_ready` отправляется после первого кадра, а пауза/звук синхронизируются с событиями платформы. Конфигурация SDK лежит в `apps/client/public/playgama-bridge-config.json`. Cloudflare Pages deploy настраивается GitHub Actions; secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_PAGES_PROJECT`.

В этом спринте нет серверной интеграции, Supabase, PvP-арены, заимствования/биржи, кланов, лидербордов, автомерджа и генераторов на поле. Предметы поступают из лута боёв, квестовой награды и магазина.
