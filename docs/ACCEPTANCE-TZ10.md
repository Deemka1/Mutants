# MUTANTS — Acceptance ТЗ №10

Дата: 2027-01-02. Ветка: `main`.

## Матрица срезов

| Срез | Область | Статус | Доказательство |
|---|---|---|---|
| 10a | Navy theme/widgets, тёмный HUD и навигация, компактные валюты, варианты кнопок, E2E brightness/overlap/primary и 10×2 screenshots | pending CI | После run TZ10a-2: run URL, проверки и artifact `tz10a-screen-captures`. |
| 10b | Иллюстрированные фоны, предметы, DNA jar и иконки | not started | — |
| 10c | Коллекция, силуэты, карточки и рамки редкости | not started | — |
| 10d | Арт противников, имена и HP; визуальная полировка экранов | not started | — |
| 10e | Дополнительные визуальные области вне 10a | not started | — |

## Критерии среза 10a

| Критерий | Статус | Доказательство |
|---|---|---|
| Navy tokens и rarity palette | pending CI | `theme.ts`; typecheck/build в TZ10a-2 run |
| Reusable widgets и назначение primary/secondary/violet/ghost/disabled | pending CI | `widgets.ts`, `GameScene.ts`; E2E primary intent count |
| HUD currency row не пересекается с header controls | pending CI | `GameScene.ts`; mobile/desktop screenshots |
| Тёмная тема на каждом из 10 экранов | pending CI | E2E `mean canvas luma < 90/255` |
| Пересечения интерактивных кнопок | pending CI | E2E `interactive overlap = 0` по bounds |
| Ровно одно главное действие на экран | pending CI | E2E `primary intent count = 1` |
| 10 экранов × mobile/desktop | pending CI | Artifact `tz10a-screen-captures` |

## Ограничения

Игровая логика, баланс, matchmaking, серверные правила, миграции, экономика и монетизация не входят в этот UI-срез. SLOT, карта дня, старый MUTANTS и секреты Cloudflare/Supabase не затрагиваются.

## Итог

Срез 10a будет принят только после полного зелёного CI, arena+clan acceptance, deploy, проверки production URL, production browser smoke и проверки реального артефакта скриншотов. До завершения run статус остаётся pending CI.
