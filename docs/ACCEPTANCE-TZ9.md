# MUTANTS — Acceptance ТЗ №9

Дата: 2027-01-01. Branch: `main`.

## Финальная проверка

- Run #204: https://github.com/Deemka1/Mutants/actions/runs/52972338747
- Проверенный commit: `825b34aa45f65ff7327f0b027fed6c37355553c0`.
- Итог workflow: `success`.
- Production: https://mutants.pages.dev
- Run #204 — шаг `Verify production URL`: HTTP `200`; HTML содержит контейнер приложения MUTANTS; entry JS получил `application/javascript`.
- Run #204 — `Production browser smoke`: `success`; подтверждены anonymous server session, cmd-state hydration, Phaser canvas, RU/EN toggle и arena state hydration.
- Свежий артефакт с проверенного commit: `tz9-screen-captures`, artifact ID `18331454276`, 9,012,430 bytes, SHA-256 `74e588e0184b7a54f79499cc9f3ab0ec2437b95c181e39e9e67910b65863972d`. Лог e2e: `10 screens × mobile/desktop screenshots` — 20 PNG (10 экранов в двух viewport).

## Матрица приёмки

| Критерий | Статус | Доказательство / ограничение |
|---|---|---|
| Run #204, CI целиком | pass | Workflow conclusion `success`; job `verify-and-deploy` завершён `success`. |
| Core tests и UX-indicator tests | pass | Run #204: core 20/20; client UX-indicator tests 4/4; RU/EN audit — 154 matching non-empty dictionary keys, TZ9 labels localized. |
| Image-avatar через PlatformAdapter | pass (контракт) | `GameScene` читает HTTPS `avatarUrl` из `PlatformAdapter.getPlayer()`, загружает изображение; при отсутствии URL/ошибке остаются инициалы. Наличие реального URL конкретной платформы не подтверждено. |
| Общий компонент прогресса/замков и таймеры | pass | Переиспользуемый `drawProgressWidget` используется на экранах коллекции, магазина, заданий и арены; сезонный остаток времени выводится через `formatCountdown`. Client UX-indicator tests — 4/4, Run #204. |
| Полный статус аренды на карточке мутанта | not-tested | В коде нет подтверждённого полного отображения аренды на карточке. Q-025 оставлен открытым; не засчитывать биржу/borrow flow как выполнение карточки. |
| Серверные пассы/ивенты и pending-бейджи | not implemented | Серверная модель пассов/ивентов и pending-бейджей не закрыта. Оставлено открытым Q-022; платная модель отдельно вынесена в Q-028. |
| Визуальная полировка плотных экранов | not-tested | Run #204 создал 20 снимков для технической проверки; оценка читаемости/композиции владельцем ещё не проводилась. Нужна визуальная приёмка по артефакту. |
| RU/EN новые подписи | pass | Run #204 RU/EN audit: 154 matching non-empty dictionary keys; TZ9 labels localized. |
| 10 экранов × mobile/desktop | pass | Run #204: e2e сообщил `10 screens × mobile/desktop screenshots`; artifact `tz9-screen-captures` ID `18331454276`, 9,012,430 bytes. |
| Три boss PNG по контракту | not implemented | Генерация остановилась на ограничении плана инструмента. Ни один boss PNG не добавлен; текущий яркий cartoon vector fallback сохранён. Контракт загрузки `/boss_<boss_id>.png` и Phaser keys `boss-<boss_id>` уже присутствуют. |
| Live server acceptance | pass | Run #204: шаг `Live server acceptance` — success. |
| Legendary/Mythic protection | pass | Run #204: `Production Legendary and Mythic protection acceptance` — success. |
| Arena acceptance | pass | Run #204: `Production arena acceptance` — success. |
| Clan/borrowing acceptance | pass | Run #204: `Production clan and borrowing acceptance` — success. |
| Deploy Cloudflare Pages | pass | Run #204: `Deploy to Cloudflare Pages` — success. |
| Verify production URL | pass | Run #204: HTTP 200; production HTML и JS entry verified; JS content-type `application/javascript`. |
| Production browser smoke | pass | Run #204: `Production browser smoke` — success; приложение гидратировалось, Phaser canvas и arena state присутствуют. |
| Игровая логика/баланс/матчмейкинг/миграции | pass (регрессия) | Run #204 core + live/arena/clan/protection acceptance — success. В финализации ТЗ №9 эти области не менялись. |

## Артефакты и ссылки

- Workflow: https://github.com/Deemka1/Mutants/actions/runs/52972338747
- Artifact: https://github.com/Deemka1/Mutants/actions/runs/52972338747/artifacts
- Commit Run #204: https://github.com/Deemka1/Mutants/commit/825b34aa45f65ff7327f0b027fed6c37355553c0
- Production: https://mutants.pages.dev

## Осознанно не сделано

- Не созданы и не подключены три PNG боссов: генератор отказал по лимиту; оставлен существующий яркий cartoon fallback.
- Не реализованы серверные пассы/ивенты и pending-бейджи; не принято решение о платной модели и экономике.
- Не добавлено полное отображение аренды на карточке мутанта.
- Не выполнена визуальная приёмка владельцем; CI screenshots не подменяют её.
- Не менялись игровая логика, баланс, матчмейкинг, миграции, монетизация и платёжные механики.
- Не трогались SLOT, карта дня, старый MUTANTS, Cloudflare/Supabase secrets.

## Итог

Run #204 подтверждает успешную техническую проверку и production deploy. Документальная финализация не означает, что перечисленные `not implemented`/`not-tested` пункты закрыты. Следующий шаг после нового зелёного CI — визуальная приёмка владельцем по свежему артефакту.


Документальная ревизия перед финальной проверкой: этот файл включён в main отдельным документальным коммитом; новый CI должен подтвердить deploy и smoke на текущем HEAD.
