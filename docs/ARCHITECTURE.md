# MUTANTS — архитектура вертикального среза

## Слои

- `apps/client` — Vite + TypeScript + Phaser 3. Сцены, интерфейс, локальное состояние представления, адаптивный canvas и i18n.
- `packages/core` — чистый TypeScript: модели, RNG, Merge, лут, буфер, лаборатория, мутанты, редкость, разбор, прогрессия, таланты и автобой. Не импортирует Phaser, DOM или SDK; расчёты детерминированы seed.
- `apps/client/src/platform` — `PlatformAdapter`, `MockAdapter`, `BridgeAdapter`. Core не зависит от платформы.
- `supabase/migrations` и `supabase/functions` — зарезервированы под ТЗ №2; в текущем спринте сервер не подключён.

## Поток

Phaser UI → core use-cases → GameState → PlatformAdapter (сохранение/платформенные функции). В ТЗ №2 сервер станет авторитетным для инвентаря, Merge, лаборатории, боёв и наград; он будет вызывать тот же `packages/core`.

## Ограничения спринта

Нет генераторов на поле, автомерджа, PvP-арены, заимствования/биржи, кланов, лидербордов и реального Supabase. Предметы поступают из PvE-лутa, квестов и магазина. Mock leaderboard — пустая заглушка.
