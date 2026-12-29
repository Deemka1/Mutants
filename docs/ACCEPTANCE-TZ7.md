# MUTANTS — Acceptance ТЗ №7

Дата: 2026-12-29. Branch: `main`.

## Матрица приёмки

| Критерий | Статус | Доказательство / ограничение |
|---|---|---|
| Яркое cartoon-направление вместо тёмного labwaste | pass (run #161) | `docs/ART_DIRECTION.md`, `apps/client/src/style.css`, Phaser scene palette |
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
| Адаптивность mobile + desktop | pass (run #161) | Playwright mobile 390×844 и desktop 1440×1000 |
| Screenshot-артефакты всех экранов mobile + desktop | pass (run #161) | Artifact `tz7-screen-captures`: 20 screenshots (10 screens × mobile + desktop) |
| Регрессия игровой логики ТЗ1–ТЗ5 | pass (run #161) | Core tests, live server, Legendary/Mythic, arena, clan/borrowing acceptance |
| CI и production deploy | run #161 success; run #163 production browser smoke exposed outdated arena click coordinate in the acceptance script, corrected in this commit and queued for rerun |
| Production URL отдаёт приложение | HTTP 200 verified in runs #161 and #164. Run #164's JS content-type check constructed a double-slash URL for root-relative Vite assets; deploy verification now resolves root-relative and relative paths correctly. |

## Осознанно не сделано

- Игровая логика, баланс, серверная авторитетность, Supabase Edge Functions и миграции не менялись.
- Не изменялись D-001…D-037 и D-039; D-038 исторически сохранено и визуально заменено D-040.
- Полноценные индивидуальные PNG/WebP-иллюстрации персонажей не включены. В репозитории есть яркие SVG-placeholder персонажи и manifest; сгенерированный concept sheet служит визуальным референсом, но не подменяет финальные исходники.
- Полноценные coach-marks поверх игровых элементов не реализованы.
- Скругление некоторых Phaser panels/buttons и унификация размеров всех второстепенных кнопок требуют дополнительной визуальной итерации.
- Ручная проверка каждого screenshot на переполнения/читаемость остаётся обязательной после получения CI artifact.

## Артефакты

Run #161 completed successfully, including deploy and production browser smoke. Run #163 exposed a stale arena-navigation coordinate; run #164 corrected that coordinate and deployed successfully, but the production asset verification constructed a double-slash URL for a root-relative Vite asset. This commit fixes URL resolution; run #165 is the final verification.
