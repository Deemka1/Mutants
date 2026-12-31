# MUTANTS — Acceptance ТЗ №8

Дата: 2026-12-31. Branch: `main`.
Финальная проверка: [Run #199](https://github.com/Deemka1/Mutants/actions/runs/52960130704), commit `584f0c0a03ad7689f63b8499e30d8228a435c03f` — полный CI завершён с `success`; Deploy, Verify production URL и Production browser smoke — `success`.

## Матрица приёмки

| Критерий | Статус | Доказательство / ограничение |
|---|---|---|
| Постоянный HUD: имя/аватар/клан/кошелёк | partial | Имя и ID берутся из `PlatformAdapter.getPlayer()`; аватар — инициалы имени, не загруженный профильный image. Клановый индикатор зависит от реально загруженного `clanData.clan`; кошелёк показывает серверное состояние essence/tokens/gene fragments. Полноценный image-avatar не реализован. |
| Авто-мердж кнопкой / cmd-auto-merge | pass | CTA подключён к существующей серверной команде. Run #199: Core tests, Live server acceptance, Deploy, Verify и Production browser smoke — success. Новые правила/баланс не добавлялись. |
| Нижняя навигация: 5 вкладок с подписями | pass | `GameScene.draw()`: Поле / Мутанты / Арена / Клан / Задания, RU/EN. Run #199 Production browser smoke — success; актуальные снимки всех 10 экранов в mobile/desktop приложены к артефакту ниже. |
| Один фокус на экран | partial | Основные разделы доступны через пять вкладок, но отдельные экраны остаются плотными. Нужна визуальная приёмка и полировка. |
| PNG мутантов по species_id, SVG только fallback | pass | `BootScene.preparePortraits()` загружает `/<species_id>.png`; `characterPortrait()` использует texture `character-<species_id>` до cartoon fallback. PNG присутствуют в `apps/client/public/`; Run #199 содержит свежие снимки коллекции/отряда/боя на обоих viewport. |
| Boss PNG и единый путь | partial | Единый контракт `/boss_<boss_id>.png` описан в `docs/ART_PROMPTS.md`; яркий cartoon fallback работает. Три PNG ещё не созданы и не закоммичены из-за лимита генерации. |
| Карточка мутанта: арт, редкость, уровень, гены, статус | partial | Карточка показывает арт, редкость, LVL, число генов и статус в отряде/защищён. Полный статус аренды на карточке отсутствует. |
| Крупные подписанные действия карточки | partial | Реализованы ЛАБА, ТАЛАНТ, РАЗОБРАТЬ, ЗАМОК/ОТКРЫТЬ и УРОВЕНЬ/BOOST через существующий `cmd-accelerate`. Статус аренды и полный визуальный polish карточки не закрыты. |
| Лаборатория из поля и карточки | pass | Поле и карточка содержат вход ЛАБА; оба ведут в существующий экран `lab`. Свежие снимки Run #199 включают экран лаборатории для mobile/desktop; Production browser smoke — success. |
| Биржа и клан-босс внутри вкладки Клан | pass | `drawClan()` содержит переходы БИРЖА и БОСС КЛАНА к существующим экранам `bourse` и `clanBoss`. Run #199 Production clan and borrowing acceptance — success; снимки клана и клан-босса включены в артефакт. |
| Боковые рейлы быстрых разделов с +N | partial | RU/EN переходы «Сезон / Задания / Магазин» и сворачивание «+1» добавлены в `GameScene.drawEventRails()`. Это навигационные рейлы, не полноценные пассы/ивенты; серверные данные и pending-бейджи не реализованы. |
| Единые прогресс/таймеры/замки/следующий лут | partial | Текущие показатели и блокировки сохранены, но единого общего компонента и сквозной унификации всех экранов нет. |
| Coach-marks поверх первых действий | not-tested | Контекстные подсказки для поля, лаборатории и арены реализованы с сохранением закрытия через `PlatformAdapter.saveCloud('tz8-coach-v1')`. Run #199 browser smoke прошёл, но отдельный интерактивный сценарий показа/закрытия coach-marks не подтверждён снимками и acceptance-тестом. |
| RU/EN аудит новых надписей | partial | Новые HUD, кнопки лаборатории, биржи, карточки и boss fallback имеют RU/EN подписи. Полный автоматизированный аудит всех старых/новых строк не выполнен. |
| 10 экранов mobile + desktop, артефакт `tz8-screen-captures` | pass | Run #199, commit `584f0c0a03ad7689f63b8499e30d8228a435c03f`: artifact ID `18327757084`, 5,937,057 bytes. В ZIP проверено ровно 20 PNG: 10 экранов × 2 viewport — onboarding, merge, collection, squad, battle, arena, clan, clan-boss, lab, quests. |
| Регрессия логики | pass | Run #199: Core tests, Live server acceptance, Legendary/Mythic protection acceptance, Production arena acceptance и Production clan and borrowing acceptance — success. Arena acceptance прошёл после исправления только тестовой фикстуры в `scripts/arena-acceptance.mjs`; игровой матчмейкинг, логика, баланс и миграции не менялись. |
| Deploy + Verify URL + production smoke | pass | Run #199 на commit `584f0c0a03ad7689f63b8499e30d8228a435c03f`: шаги Deploy to Cloudflare Pages, Verify production URL и Production browser smoke — `success`. Production: https://mutants.pages.dev. |

## Осознанно не сделано / ограничения

- Не менялись игровой баланс, core-правила, боевые операции, матчмейкинг, схема БД и миграции.
- Не трогались SLOT, карта дня, старый MUTANTS и Cloudflare/Supabase secrets.
- Три boss PNG ожидают сброса лимита генерации; сейчас используется единый путь загрузки и cartoon fallback.
- Полноценные пассы/ивенты с серверными pending-бейджами не реализованы.
- HUD использует имя/ID и игровые валюты; полноценный image-avatar через платформенный адаптер не реализован.
- Статус аренды не отображается на карточке во всех нужных состояниях.
- Общий компонент прогресса/таймеров/замков и полировка плотных экранов остаются открытыми задачами.
- Coach-marks не получили отдельного интерактивного acceptance-теста; поэтому статус оставлен not-tested.
- Визуальная приёмка владельцем не выполнена. CI screenshots подтверждают наличие экранов и успешный smoke, но не заменяют оценку читаемости/композиции.

## Артефакты и проверка

- Финальный кодовый commit: `584f0c0a03ad7689f63b8499e30d8228a435c03f`.
- Полный зелёный workflow: [Run #199](https://github.com/Deemka1/Mutants/actions/runs/52960130704).
- Свежий артефакт `tz8-screen-captures`: [artifact 18327757084](https://github.com/Deemka1/Mutants/actions/runs/52960130704#artifacts).
- Состав ZIP проверен: 10 именованных экранов в mobile и desktop вариантах (20 PNG).
- Production URL: https://mutants.pages.dev.
