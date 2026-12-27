# ADR 0001 — Platform Adapter

- Статус: принято.
- Контекст: платформенные API рекламы, сохранений, покупок и рейтингов нельзя смешивать с игровым ядром.
- Решение: `PlatformAdapter` изолирует `init`, player, rewarded/interstitial ads, cloud save/load, purchase, catalog и leaderboard. Dev использует `MockAdapter`, production — `BridgeAdapter` поверх Playgama Bridge.
- Последствия: core остаётся SDK-независимым; адаптеры можно менять без переписывания правил игры. Rewarded-награда выдаётся только после callback подтверждения просмотра; на время рекламы платформа управляет показом.
