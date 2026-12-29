
# MUTANTS — приёмка ТЗ №4
| Критерий | Статус | Доказательство |
|---|---|---|
| Дифференциальный тест талантов: одинаковый seed/состав, урон различается | pass | `packages/core/test/core.test.ts`, test `same seed and squad produce a measurable damage difference with an equipped talent`; CI run #61 |
| 1×/2×/skip дают одинаковый серверный итог и награды | pass | `packages/core/test/core.test.ts`, test `1x, 2x and skip preserve the same server summary`; CI run #61 |
| Таблица приёмки ТЗ №3 заполнена явно | pass | `docs/ACCEPTANCE-TZ3.md` |
| Победа и поражение меняют trophies и tokens | not-tested | Скрипт `scripts/arena-acceptance.mjs` проверяет фактический исход одного матча и правильный delta; отдельное принудительное покрытие обоих исходов пока отсутствует |
| Снимок защиты используется в бою | pass | `scripts/arena-acceptance.mjs`, проверка `defender_snapshot` после изменения защиты; CI run #62 (ожидает выполнения) |
| Bot fallback в низкой лиге | pass | `scripts/arena-acceptance.mjs`, matchmake на 600 трофеях вне диапазона живых соперников; CI run #62 (ожидает выполнения) |
| Магазин списывает токены и выдаёт товар | pass | `scripts/arena-acceptance.mjs`, покупка `high_dna`; CI run #62 (ожидает выполнения) |
| Season-claim один раз за сезон | pass | `scripts/arena-acceptance.mjs`, изолированный закрытый сезон и повторный claim; CI run #62 (ожидает выполнения) |
| Rollover закрывает сезон и открывает новый | not-tested | Запуск по расписанию добавлен; активный production-сезон не форсировался ради теста, фактическое закрытие будет после даты окончания |
| Заимствование мутанта в арене отклоняется | pass | `scripts/arena-acceptance.mjs`, тест `arena_borrowed_mutant_forbidden`; CI run #62 (ожидает выполнения) |
| Регресс ТЗ2/ТЗ3 | pass | CI run #61, job Live server acceptance + Production Legendary and Mythic protection acceptance |
| Dev offline | pass | CI run #61, job Browser smoke test с `VITE_USE_SERVER=false` |
| CI и production URL | fail | CI run #61: build, миграции и Deploy Success; HTTP 200, но Production browser smoke не прошёл — MIME `text/html` вместо JavaScript для одного module script |
| RU/EN production | not-tested | Browser smoke не дошёл до Phaser и переключения языка |
