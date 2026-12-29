# MUTANTS — Acceptance ТЗ №6

Результаты CI подтверждены run [#122](https://github.com/Deemka1/Mutants/actions/runs/52569001307) на commit df743069eb9cb348dcd8d604c53e0dd37d5ff1d6. Скриншоты: [artifact tz6-screen-captures](https://github.com/Deemka1/Mutants/actions/runs/52569001307#artifacts) — 20 файлов (10 экранов × mobile/desktop).

| Критерий | Статус | Доказательство |
|---|---|---|
| Арт-направление, палитра и анатомия карточки описаны | pass | docs/ART_DIRECTION.md, GDD visual section, D-038; commit df743069 |
| Процедурный atlas загружается клиентом | pass | BootScene preload; Production build и Browser smoke run #122; atlas SVG/JSON в apps/client/public/assets |
| Loading screen | pass | BootScene preload progress UI; production build run #122 |
| Onboarding screen | pass | Browser smoke test run #122; mobile-onboarding.png и desktop-onboarding.png в artifact |
| Merge: предметные иконки, подсветка одинаковых пар и буфер-панель | pass | GameScene.drawMerge; mobile-merge.png и desktop-merge.png в artifact #122 |
| Merge pop-анимация | pass | Tween на иконке при успешном merge; production build run #122. Визуальный тайминг не измерялся |
| Lab: аппарат и банка ДНК | pass | GameScene.drawLab; mobile-lab.png и desktop-lab.png в artifact #122 |
| Lab rarity reveal с отдельным цветом каждой редкости | not-tested | Есть flash, но нет подтверждённого отдельного rarity-color reveal для всех шести редкостей |
| Collection: карточки с портретом, рамкой, классом, гемом, уровнем, генами и талантом | pass | GameScene.drawCollection; mobile-collection.png и desktop-collection.png в artifact #122 |
| Collection: фильтры класса и редкости | pass | Циклические class/rarity filters и reset в GameScene; production build run #122 |
| Squad: три слота и позиции front/middle/back | pass | GameScene.drawSquad; mobile-squad.png и desktop-squad.png в artifact #122 |
| Battle: визуал 3v3, HP bars и damage popup | pass | GameScene.drawBattle и playServerBattleLog; mobile-battle.png и desktop-battle.png; серверная логика не менялась |
| Battle: статусы и фактическая работа 1×/2×/skip в ходе боя | not-tested | Скриншоты подтверждают экран, но CI screenshot flow не запускал бой и не проверял переключение контролов/статусные эффекты |
| Arena screen | pass | mobile-arena.png и desktop-arena.png; Production arena acceptance run #122 |
| Clan: leaderboard, roster, roles, contribute и invitations UI | pass | GameScene.drawClan; social acceptance run #122; mobile-clan.png и desktop-clan.png |
| Clan search by text / filters | not-tested | Текущий API предоставляет leaderboard; полноценный серверный поиск не добавлялся |
| Clan boss: HP, phase, contribution, attack и claim UI | pass | GameScene.drawClanBoss; social acceptance run #122; mobile-clan-boss.png и desktop-clan-boss.png |
| Clan borrowing requests: отдельный список входящих запросов | not-tested | cmd-clan-state не возвращает список borrow requests; UI честно показывает отсутствие данных, API не расширялся |
| Bourse: карточки лотов, мои лоты, аренда и borrow grants | pass | GameScene.drawBourse; social acceptance run #122; mobile-bourse.png и desktop-bourse.png |
| Clan/boss/bourse: отсутствие ID prompt dialogs | pass | e2e static assertion window.prompt absent; Browser smoke run #122 |
| RU/EN toggle | pass | Production browser smoke run #122: RU/EN toggle и arena state hydration |
| Mobile + desktop portrait layout | pass | Browser smoke run #122: 390×844 и 1440×1000; 20 screenshot files в artifact |
| CI сохраняет 10 экранов × 2 viewport | pass | Upload visual acceptance screenshots success; artifact tz6-screen-captures run #122 |
| Регрессия логики ТЗ1–ТЗ5 | pass | Core tests, Live server acceptance, Legendary/Mythic protection, Production arena acceptance, Production clan and borrowing acceptance — все success в run #122 |
| Deploy to Cloudflare Pages | pass | run #122, Deploy to Cloudflare Pages — success |
| Production URL HTTP 200 и HTML/JS entry | pass | run #122, Verify production URL: HTTP 200; JS Content-Type application/javascript |
| Production browser smoke | pass | run #122: anonymous server session, cmd-state hydration, Phaser canvas, RU/EN, cmd-arena-state HTTP 200 |
| Полное визуальное отсутствие серых заглушек на всех экранах | not-tested | Артефакты приложены, но отдельная ручная визуальная ревизия всех 20 изображений не проводилась |

## Осознанно не сделано / ограничения

- Реальные детализированные иллюстрации мутантов — отдельный арт-этап; сейчас используются процедурные оригинальные силуэты.
- Полноценная выдача списка клановых borrow requests не поддерживается текущим ответом cmd-clan-state; API не менялся.
- Полнотекстовый серверный поиск кланов и фильтрация биржи не добавлялись; кланы отображаются по leaderboard.
- Rarity reveal с шестью отдельными цветовыми анимациями не подтверждён; есть общий лабораторный flash.
- Статусные эффекты и переключение 1×/2×/skip во время реального боя не проверялись отдельным interaction-тестом.
- Звук и музыкальное оформление не добавлялись.
- Атлас загружается при старте клиента единым пакетом; отдельная lazy-load сегментация не реализована.
- Ручная арт-дирекшн ревизия всех screenshot-артефактов остаётся отдельным QA-пунктом.
- Игровая логика, баланс, формулы боя, серверная авторитетность и миграции ТЗ1–ТЗ5 не изменялись.
