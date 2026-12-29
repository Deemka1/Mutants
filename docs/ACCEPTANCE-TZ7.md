# MUTANTS — Acceptance ТЗ №7

Дата: 2026-12-29. Branch: `main`.

## Матрица приёмки

| Критерий | Статус | Доказательство / ограничение |
|---|---|---|
| Яркое cartoon-направление вместо тёмного labwaste | pass (run #167) | `docs/ART_DIRECTION.md`, `apps/client/src/style.css`, Phaser scene palette |
| D-038 сохранено в истории и помечено заменённым | pass | `docs/DECISIONS.md`: D-038 → D-040 |
| D-040 добавлено без изменения D-001…D-039, кроме визуальной части D-038 | pass | `docs/DECISIONS.md` |
| Светлые панели, толстые тёмные обводки, яркие кнопки | partial | Новая светлая палитра и толстые обводки; часть старых Phaser-прямоугольников ещё не имеет скругления |
| Нижняя навигация Merge/Lab/Collection/Squad/Arena/Clan/Bourse с иконками и подписями | implemented; run #167 pass | `GameScene.draw()`; 7 нижних пунктов |
| Заголовки экранов и главные текстовые действия | partial | Основные действия подписаны; не все экраны имеют единственную визуально доминирующую CTA |
| Merge: подсказка о перетаскивании одинаковых предметов и подсветка пар | implemented; run #167 pass | `GameScene.drawMerge()` |
| Карточки мутантов: имя/класс/редкость/уровень и рамка редкости | partial | Текстовые поля и цветовая рамка есть; карточка остаётся компактной строкой коллекции |
| Бой: крупная кнопка «В БОЙ», 1×/2×/skip с подписями | partial | Кнопки подписаны; отдельная кнопка «В БОЙ» запускает normal, рядом остаются Elite/Boss |
| Coach-marks на первые действия | not implemented | Сейчас сохранён отдельный onboarding guide screen; пошаговые контекстные coach-marks не добавлены |
| RU/EN | pass | Существующий словарь и language toggle сохранены; новые надписи имеют RU/EN |
| 15 видов персонажей | partial | Создана единая яркая SVG-placeholder серия для 15 species и манифест. Сгенерированная концепт-иллюстрация не интегрирована в runtime; индивидуальные PNG/WebP production-иллюстрации требуют отдельного экспорта/арт-ревью |
| Интеграция загрузки персонажей | implemented; run #167 pass | `BootScene.preload()` загружает 15 SVG; `GameScene.characterPortrait()` использует текстуры с дружелюбным fallback |
| Иконки UI | partial | Используется текущий UI atlas; отдельный обновлённый набор SVG icons не изготовлен |
| Производительность: атлас/сжатие | partial | UI atlas сохраняется единым; runtime placeholders use lightweight Phaser Graphics. SVG art slots are not loaded; separate WebP/texture atlas optimization is not done |
| Адаптивность mobile + desktop | pass (run #167) | Playwright mobile 390×844 и desktop 1440×1000 |
| Screenshot-артефакты всех экранов mobile + desktop | pass (run #167) | Artifact `tz7-screen-captures`: 20 screenshots (10 screens × mobile + desktop) |
| Регрессия игровой логики ТЗ1–ТЗ5 | pass (run #167) | Core tests, live server, Legendary/Mythic, arena, clan/borrowing acceptance |
| CI и production deploy | pass (run #167); production browser smoke, deploy and server acceptance all green |
| Production URL отдаёт приложение | pass (run #167) | HTTP 200 and JavaScript asset content-type verified |

## Осознанно не сделано

- Игровая логика, баланс, серверная авторитетность, Supabase Edge Functions и миграции не менялись.
- Не изменялись D-001…D-037 и D-039; D-038 исторически сохранено и визуально заменено D-040.
- Полноценные индивидуальные PNG/WebP-иллюстрации персонажей не включены. В репозитории есть яркие SVG-placeholder персонажи и manifest; сгенерированный concept sheet служит визуальным референсом, но не подменяет финальные исходники.
- Полноценные coach-marks поверх игровых элементов не реализованы.
- Скругление некоторых Phaser panels/buttons и унификация размеров всех второстепенных кнопок требуют дополнительной визуальной итерации.
- Ручная проверка каждого screenshot на переполнения/читаемость остаётся обязательной после получения CI artifact.

## Артефакты

Run #167 completed successfully: core tests, production build, mobile/desktop browser smoke, screenshots, live server acceptance, Legendary/Mythic protection, arena, clan/borrowing, Cloudflare deploy, production URL verification and production browser smoke all passed.
