# MUTANTS — Acceptance ТЗ №6

Матрица заполняется только после CI run со скриншотами и проверками. До подтверждения статусы остаются not-tested.

| Критерий | Статус | Доказательство |
|---|---|---|
| Art direction, палитра и анатомия карточки зафиксированы | not-tested | Ожидает CI run и визуальной проверки |
| Процедурный atlas: 7 классов, 16 предметных иконок, DNA, аппарат, боссы, кланы, редкости | not-tested | Ожидает загрузки atlas в browser smoke |
| Loading/onboarding визуально отображается | not-tested | Ожидает screenshot onboarding mobile + desktop |
| Merge: предметные иконки, подсветка пар, merge pop, буфер | not-tested | Ожидает screenshot merge mobile + desktop |
| Lab: аппарат, банка ДНК, reveal flash | not-tested | Ожидает screenshot lab mobile + desktop |
| Collection: карточки, фильтры, панель талантов | not-tested | Ожидает screenshot collection mobile + desktop; таланты проверяются отдельно |
| Squad: три слота и позиции фронт/середина/тыл | not-tested | Ожидает screenshot squad mobile + desktop |
| Battle: 3v3, HP bars, damage popup, status markers, 1×/2×/skip | not-tested | Ожидает screenshot battle и browser smoke; исход боя серверный |
| Arena: лига/трофеи/токены/противник/магазин/сезон | not-tested | Ожидает screenshot arena mobile + desktop |
| Clan: leaderboard, состав/роли, contribute, invitations/requests | not-tested | Ожидает screenshot clan mobile + desktop и API acceptance |
| Clan boss: HP/phase/contribution/attack/claim | not-tested | Ожидает screenshot clan-boss mobile + desktop и API acceptance |
| Bourse: listings, own listings, rent, borrow grants; без ID prompt | not-tested | Ожидает screenshot bourse mobile + desktop и API acceptance |
| Clan/boss/bourse используют списки и UI controls, без window.prompt | not-tested | Ожидает static check и screenshot evidence |
| RU/EN, mobile + desktop portrait layout | not-tested | Ожидает browser smoke 390×844 и 1440×1000 |
| CI сохраняет 10 экранов × 2 viewport как screenshot artifact | not-tested | Ожидает artifact tz6-screen-captures в успешном run |
| Регрессия логики ТЗ1–ТЗ5 | not-tested | Ожидает npm test и live server/arena/social acceptance jobs |
| Deploy to Cloudflare Pages и production URL HTTP 200 | not-tested | Ожидает Deploy=Success и Verify production URL |

## Осознанно не входит в ТЗ №6

- Реальные детализированные иллюстрации мутантов — отдельный арт-этап; сейчас используются процедурные силуэты.
- Звук и музыкальное оформление — не блокер.
- Текущий cmd-clan-state не возвращает список clan borrow requests; UI не подменяет отсутствующие данные. Для полноценного списка требуется отдельное API-расширение, без изменения в визуальном style-pass.
- Полноценная серверная фильтрация/поиск кланов и биржи не добавляется; используются существующие списки API.
- Нагрузочные/конкурентные проверки механик не входят в визуальный acceptance.
