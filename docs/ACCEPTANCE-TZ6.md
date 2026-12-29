# MUTANTS — Acceptance ТЗ №6

Итоговые проверки подтверждены run [#123](https://github.com/Deemka1/Mutants/actions/runs/52570660060) на commit cf1525310f6cb83d2fa1732788560833707da1c5. Screenshot artifact: [tz6-screen-captures](https://github.com/Deemka1/Mutants/actions/runs/52570660060#artifacts) — 20 файлов (10 экранов × mobile/desktop).

| Критерий | Статус | Доказательство |
|---|---|---|
| Арт-направление, палитра и анатомия карточки описаны | pass | docs/ART_DIRECTION.md, GDD visual section, D-038; commit cf152531 |
| Процедурный atlas загружается клиентом | pass | BootScene.preload; Production build и Browser smoke run #123; SVG/JSON atlas в apps/client/public/assets |
| Loading screen | pass | BootScene preload progress UI; Production build run #123 |
| Onboarding screen | pass | Browser smoke test run #123; mobile-onboarding.png и desktop-onboarding.png в artifact |
| Merge: предметные иконки, подсветка одинаковых пар и буфер-панель | pass | GameScene.drawMerge; mobile-merge.png и desktop-merge.png в artifact #123 |
| Merge pop-анимация при успешном слиянии | not-tested | Tween добавлен в код, но CI не подтверждает фактическое успешное слияние и проигрывание pop в браузере |
| Lab: аппарат и банка ДНК | pass | GameScene.drawLab; mobile-lab.png и desktop-lab.png в artifact #123 |
| Lab rarity reveal с отдельным цветом каждой редкости | not-tested | Есть общий flash, но нет отдельного подтверждённого rarity-color reveal для всех шести редкостей |
| Collection: карточки с портретом, рамкой, классом, гемом, уровнем, генами и талантом | pass | GameScene.drawCollection; mobile-collection.png и desktop-collection.png в artifact #123 |
| Collection: фильтры класса и редкости | not-tested | Контролы реализованы, но CI не выполняет нажатия и не проверяет результат фильтрации |
| Squad: три слота и позиции front/middle/back | pass | GameScene.drawSquad; mobile-squad.png и desktop-squad.png в artifact #123 |
| Battle: экран состава 3v3 и HP bars | pass | GameScene.drawBattle; mobile-battle.png и desktop-battle.png в artifact #123 |
| Battle: фактическое обновление HP, damage popup и статусные эффекты по log | not-tested | Визуализация реализована в playServerBattleLog, но browser smoke не запускает бой и не проверяет playback |
| Battle: 1×/2×/skip во время реального боя | not-tested | Кнопки есть, но CI не проверяет их поведение во время боя |
| Arena screen | pass | mobile-arena.png и desktop-arena.png; Production arena acceptance run #123 |
| Clan: leaderboard, roster, roles, contribute и invitations UI | pass | GameScene.drawClan; social acceptance run #123; mobile-clan.png и desktop-clan.png |
| Clan search by text / filters | not-tested | Текущий API предоставляет leaderboard; полноценный серверный поиск не добавлялся |
| Clan boss: HP, phase, contribution, attack и claim UI | pass | GameScene.drawClanBoss; social acceptance run #123; mobile-clan-boss.png и desktop-clan-boss.png |
| Clan borrowing requests: отдельный список входящих запросов | not-tested | cmd-clan-state не возвращает список borrow requests; UI показывает отсутствие данных, API не расширялся |
| Bourse: карточки лотов, мои лоты, аренда и borrow grants | pass | GameScene.drawBourse; social acceptance run #123; mobile-bourse.png и desktop-bourse.png |
| Clan/boss/bourse: отсутствие ID prompt dialogs | pass | e2e static assertion window.prompt absent; Browser smoke run #123 |
| RU/EN toggle | pass | Production browser smoke run #123: RU/EN toggle и arena state hydration |
| Mobile + desktop portrait layout | pass | Browser smoke run #123: 390×844 и 1440×1000; 20 screenshot files в artifact |
| CI сохраняет 10 экранов × 2 viewport | pass | Upload visual acceptance screenshots success; artifact tz6-screen-captures run #123 |
| Регрессия логики ТЗ1–ТЗ5 | pass | Core tests, Live server acceptance, Legendary/Mythic protection, Production arena acceptance, Production clan and borrowing acceptance — все success в run #123 |
| Deploy to Cloudflare Pages | pass | run #123, Deploy to Cloudflare Pages — success |
| Production URL HTTP 200 и HTML/JS entry | pass | run #123, Verify production URL: HTTP 200; JS Content-Type application/javascript |
| Production browser smoke | pass | run #123: anonymous server session, cmd-state hydration, Phaser canvas, RU/EN, cmd-arena-state HTTP 200 |
| Полное визуальное отсутствие серых заглушек на всех экранах | not-tested | Артефакты приложены, но отдельная ручная визуальная ревизия всех 20 изображений не проводилась |

## Осознанно не сделано / ограничения

- Реальные детализированные иллюстрации мутантов — отдельный арт-этап; сейчас используются процедурные оригинальные силуэты.
- Полноценная выдача списка клановых borrow requests не поддерживается текущим ответом cmd-clan-state; API не менялся.
- Полнотекстовый серверный поиск кланов и фильтрация биржи не добавлялись; кланы отображаются по leaderboard.
- Rarity reveal с шестью отдельными цветовыми анимациями не подтверждён; есть общий лабораторный flash.
- Фактическое проигрывание merge pop, class/rarity filter interaction и battle playback/controls не покрыты автоматическим interaction-тестом.
- Звук и музыкальное оформление не добавлялись.
- Атлас загружается при старте клиента единым пакетом; отдельная lazy-load сегментация не реализована.
- Ручная арт-дирекшн ревизия всех screenshot-артефактов остаётся отдельным QA-пунктом.
- Игровая логика, баланс, формулы боя, серверная авторитетность и миграции ТЗ1–ТЗ5 не изменялись.
