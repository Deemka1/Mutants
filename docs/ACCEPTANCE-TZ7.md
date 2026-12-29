# MUTANTS — Acceptance ТЗ №7

Дата: 2026-12-29. Branch: `main`.

## Матрица приёмки

| Критерий | Статус | Доказательство / ограничение |
|---|---|---|
| Яркое cartoon-направление вместо тёмного labwaste | implemented, CI pending | `docs/ART_DIRECTION.md`, `apps/client/src/style.css`, Phaser scene palette |
| D-038 сохранено в истории и помечено заменённым | pass | `docs/DECISIONS.md`: D-038 → D-040 |
| D-040 добавлено без изменения D-001…D-039, кроме визуальной части D-038 | pass | `docs/DECISIONS.md` |
| Светлые панели, толстые тёмные обводки, яркие кнопки | partial | Новая светлая палитра и толстые обводки; часть старых Phaser-прямоугольников ещё не имеет скругления |
| Нижняя навигация Merge/Lab/Collection/Squad/Arena/Clan/Bourse с иконками и подписями | implemented, CI pending | `GameScene.draw()`; 7 нижних пунктов |
| Заголовки экранов и главные текстовые действия | partial | Основные действия подписаны; не все экраны имеют единственную визуально доминирующую CTA |
| Merge: подсказка о перетаскивании одинаковых предметов и подсветка пар | implemented, CI pending | `GameScene.drawMerge()` |
| Карточки мутантов: имя/класс/редкость/уровень и рамка редкости | partial | Текстовые поля и цветовая рамка есть; карточка остаётся компактной строкой коллекции |
| Бой: крупная кнопка «В БОЙ», 1×/2×/skip с подписями | partial | Кнопки подписаны; отдельная кнопка «В БОЙ» запускает normal, рядом остаются Elite/Boss |
| Coach-marks на первые действия | not implemented | Сейчас сохранён отдельный onboarding guide screen; пошаговые контекстные coach-marks не добавлены |
| RU/EN | pass | Существующий словарь и language toggle сохранены; новые надписи имеют RU/EN |
| 15 видов персонажей | partial | Создана единая яркая SVG-placeholder серия для 15 species и манифест. Сгенерированная концепт-иллюстрация не интегрирована в runtime; индивидуальные PNG/WebP production-иллюстрации требуют отдельного экспорта/арт-ревью |
| Интеграция загрузки персонажей | implemented, CI pending | `BootScene.preload()` загружает 15 SVG; `GameScene.characterPortrait()` использует текстуры с дружелюбным fallback |
| Иконки UI | partial | Используется текущий UI atlas; отдельный обновлённый набор SVG icons не изготовлен |
| Производительность: атлас/сжатие | partial | UI atlas сохраняется единым; 15 placeholder SVG кешируются при preload. Отдельная оптимизация WebP/texture atlas персонажей не выполнена |
| Адаптивность mobile + desktop | pending CI | Playwright viewport 390×844 и 1440×1000; screenshots запланированы |
| Screenshot-артефакты всех экранов mobile + desktop | pending CI | Workflow upload artifact `tz7-screen-captures`; e2e создаёт 10 × 2 screenshots |
| Регрессия игровой логики ТЗ1–ТЗ5 | pending CI | Workflow запускает core tests и существующие live/server acceptance suites; логика/баланс/миграции не менялись в ТЗ7 |
| CI и production deploy | pending CI | Run будет зафиксирован после завершения Actions |
| Production URL отдаёт приложение | pending CI | Workflow проверяет HTTP 200 и production browser smoke |

## Осознанно не сделано

- Игровая логика, баланс, серверная авторитетность, Supabase Edge Functions и миграции не менялись.
- Не изменялись D-001…D-037 и D-039; D-038 исторически сохранено и визуально заменено D-040.
- Полноценные индивидуальные PNG/WebP-иллюстрации персонажей не включены. В репозитории есть яркие SVG-placeholder персонажи и manifest; сгенерированный concept sheet служит визуальным референсом, но не подменяет финальные исходники.
- Полноценные coach-marks поверх игровых элементов не реализованы.
- Скругление некоторых Phaser panels/buttons и унификация размеров всех второстепенных кнопок требуют дополнительной визуальной итерации.
- Ручная проверка каждого screenshot на переполнения/читаемость остаётся обязательной после получения CI artifact.

## Артефакты

Заполняется после завершения GitHub Actions run. До этого статусы CI/deploy/screenshots не объявляются успешными.
