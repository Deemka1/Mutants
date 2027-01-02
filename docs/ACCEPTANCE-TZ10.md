# MUTANTS — Acceptance ТЗ №10

Дата: 2027-01-02. Ветка: `main`.

## Матрица срезов

| Срез | Область | Статус | Доказательство |
|---|---|---|---|
| 10a | Токены и виджеты theme/widgets; базовый тёмный фон, панели и кнопки; HUD и навигация; валюты; тёмный CSS; smoke screenshots | not verified | Ожидается CI run и артефакт `tz10a-screen-captures`. |
| 10b | Иллюстрированные фоны, предметы, DNA jar и иконки | not started | — |
| 10c | Коллекция, силуэты, карточки и рамки редкости | not started | — |
| 10d | Арт противников, имена и HP; визуальная полировка экранов | not started | — |
| 10e | Полная матрица E2E, проверки яркости и пересечений всех интерактивных областей | not started | — |

## Критерии среза 10a

| Критерий | Статус | Доказательство |
|---|---|---|
| theme.ts содержит заданные navy/secondary/success/danger и rarity tokens | pending | Требует typecheck/build |
| widgets.ts содержит panel/button/chip/progressBar/badge/tabBar/cardFrame | pending | Требует typecheck/build |
| GameScene точечно использует theme/widgets; логика не менялась | pending | Требует diff review |
| HUD и нижняя навигация тёмные; RU/EN подписи сохранены | pending | Требует реальных скриншотов |
| Валюты не обрезаются | pending | Требует реальных скриншотов mobile/desktop |
| 10 экранов × mobile/desktop | pending | Требует артефакта tz10a-screen-captures |
| Средняя яркость фона ниже порога | not implemented | Автоматический анализ пикселей пока не добавлен |
| Пересечения интерактивных областей = 0 | not implemented | Автоматический сбор и анализ bounding boxes пока не добавлен |

## Область изменений

Не менялись намеренно: игровая логика, баланс, матчмейкинг, серверные правила, миграции, экономика и монетизация. SLOT, карта дня, старый MUTANTS и секреты Cloudflare/Supabase вне области работы.

## Итог

Срез 10a нельзя считать принятым до успешного CI run, проверки production URL, production browser smoke и изучения реальных скриншотов. Остальные срезы 10b–10e не начаты.
