# MUTANTS — Acceptance ТЗ №8

Дата: 2026-12-31. Branch: `main`.

## Матрица приёмки

| Критерий | Статус | Доказательство / ограничение |
|---|---|---|
| Постоянный HUD: имя/аватар/клан/кошелёк | partial | Имя и ID берутся из `PlatformAdapter.getPlayer()`; аватар — инициалы имени, не загруженный профильный image. Клановый индикатор появляется по реально загруженному `clanData.clan`; кошелёк показывает серверное состояние essence/tokens/gene fragments. Не все поля профиля и клановый эмблемный аватар доступны в HUD. |
| Авто-мердж кнопкой / cmd-auto-merge | pass | Live server acceptance in Run #192 passed; command is exposed through the field CTA. UI changes in #194/#195 do not alter the command. |
| Нижняя навигация: 5 вкладок с подписями | pass | `GameScene.draw()`: Поле / Мутанты / Арена / Клан / Задания. Подписи RU/EN. Run #192 прошёл browser smoke, deploy, verify и production smoke. |
| Один фокус на экран | partial | Пять основных вкладок есть, но некоторые экраны сохраняют старую плотную компоновку и не прошли отдельную визуальную приёмку. |
| PNG мутантов по species_id, SVG только fallback | pass | `BootScene.preparePortraits()` загружает `/<species_id>.png`; `characterPortrait()` использует texture `character-<species_id>` до яркого cartoon fallback. PNG файлы присутствуют в `apps/client/public/`. Run #192 артефакт `tz8-screen-captures` содержит коллекцию и бой для mobile/desktop. |
| Boss PNG и единый путь | not implemented | Единый контракт установлен: `/boss_<boss_id>.png`, имена описаны в `docs/ART_PROMPTS.md`. PNG не созданы и не закоммичены из-за временного лимита генерации. До появления файлов используется яркий векторный cartoon fallback. |
| Карточка мутанта: арт, редкость, уровень, гены, статус | partial | В карточке/выбранном мутанте показываются арт, редкость, LVL, число генов и статус в отряде/защищён. Статус аренды не связан со всеми данными аренды, поэтому не отмечен как полностью принятый. |
| Крупные подписанные действия карточки | partial | Добавлены ЛАБА, ТАЛАНТ, РАЗОБРАТЬ, ЗАМОК/ОТКРЫТЬ и кнопка УРОВЕНЬ/BOOST, подключённая к существующему `cmd-accelerate` (`accelerateSelected`). Ожидает Run #194; отдельная новая механика не создавалась. |
| Лаборатория из поля и карточки | pass | Поле содержит кнопку ЛАБА; выбранная карточка мутанта содержит кнопку ЛАБА. Маршруты ведут в существующий экран `lab`. |
| Биржа и клан-босс внутри вкладки Клан | pass | В `drawClan()` добавлены явные кнопки БИРЖА и БОСС КЛАНА; они ведут на экраны `bourse` и `clanBoss`. Run #192 visual smoke screenshots include clan and clan-boss screens. |
| Боковые рейлы быстрых разделов с +N | not-tested | Добавлены RU/EN быстрые переходы «Сезон / Задания / Магазин» и сворачивание «+1» в `GameScene.drawEventRails()`. Это не полноценные пассы/ивенты: источники данных и бейджи pending отсутствуют. Ожидает Run #194. |
| Единые прогресс/таймеры/замки/следующий лут | partial | Существующие показатели и блокировки сохранены, но общего компонента и сквозной унификации всех экранов нет. |
| Coach-marks поверх первых действий | not-tested | Добавлены контекстные подсказки для поля, лаборатории и арены; закрытие сохраняется через `PlatformAdapter.saveCloud('tz8-coach-v1')`. Ожидает Run #194 и визуальную проверку скриншотов. |
| RU/EN аудит новых надписей | partial | Новые HUD, кнопки лаборатории, биржи, карточки и boss fallback имеют RU/EN подписи. Полный автоматизированный аудит всех старых/новых строк не выполнен. |
| 10 экранов mobile + desktop, артефакт `tz8-screen-captures` | pass | Run #192 (commit `f6e236d`) опубликовал артефакт `tz8-screen-captures`, artifact ID `18325560271`, 5,791,161 bytes. `e2e/smoke.mjs` проверяет 10 экранов × 2 viewport и размеры файлов. Новый артефакт Run #194 ожидается отдельно для актуального UI. |
| Регрессия логики | not-tested | Run #192 Core tests and live acceptance passed on baseline `f6e236d`; UI commits `be43d14` and `a77c8a2` still await full CI #195. No game rules, balance, server commands or migrations changed in these commits. |
| Deploy + Verify URL + production smoke | pass (baseline) | Run #192: все шаги 21 Deploy, 22 Verify production URL и 23 Production browser smoke — `success` на commit `f6e236d`. Новые UI-коммиты ожидают полного Run #194. |

## Осознанно не сделано

- Не менялись баланс, core-правила, серверные боевые операции, схема БД и миграции.
- Не трогались SLOT, карта дня, старый MUTANTS и Cloudflare secrets.
- Три boss PNG ожидают сброса лимита генерации; сейчас интегрирован только единый путь загрузки и яркий cartoon fallback.
- Боковые быстрые рейлы и coach-marks добавлены в текущих коммитах, но ожидают Run #194; полноценные пассы/ивенты с серверными pending-бейджами не реализованы.
- HUD использует реальные имя/ID игрока и игровые валюты, но не полноценный профильный image avatar.
- Полноценный аватар профиля не реализован: текущий контракт платформы возвращает только ID и имя. Кнопка ускорения подключена к существующему `cmd-accelerate`.
- Скриншоты Run #192 подтверждены; скриншоты текущего UI-коммита ожидают Run #194.

## Артефакты

- Предыдущий подтверждённый baseline: [Run #187](https://github.com/Deemka1/Mutants/actions/runs/52950788387).
- Подтверждённый baseline артефакт: Run #192 / `tz8-screen-captures` (artifact ID `18325560271`).
- Ожидаемый актуальный артефакт: `tz8-screen-captures` из Run #194.
