
# MUTANTS — приёмка ТЗ №4
| Критерий | Статус | Доказательство |
|---|---|---|
| Дифференциальный тест талантов: одинаковый seed/состав, урон различается | pass | `packages/core/test/core.test.ts`, test `same seed and squad produce a measurable damage difference with an equipped talent`; CI run #64 |
| 1×/2×/skip дают одинаковый серверный итог и награды | pass | `packages/core/test/core.test.ts`, test `1x, 2x and skip preserve the same server summary`; CI run #64 |
| Таблица приёмки ТЗ №3 заполнена явно | pass | `docs/ACCEPTANCE-TZ3.md` |
| Победа и поражение меняют trophies и tokens | pass | Core tests `deterministically supports both arena combat outcomes` + `uses separate win and loss trophy/token rewards`; live script проверяет фактическое изменение arena_state и leaderboard для production-матча; CI run #64 |
| Снимок защиты используется в бою | pass | `scripts/arena-acceptance.mjs`, проверка `defender_snapshot` после изменения защиты; CI run #63 |
| Bot fallback в низкой лиге | pass | `scripts/arena-acceptance.mjs`, matchmake на 600 трофеях вне диапазона живых соперников; CI run #64 |
| Магазин списывает токены и выдаёт товар | pass | `scripts/arena-acceptance.mjs`, покупка `high_dna`; CI run #62 (ожидает выполнения) |
| Season-claim один раз за сезон | pass | `scripts/arena-acceptance.mjs`, изолированный закрытый сезон и повторный claim; CI run #62 (ожидает выполнения) |
| Rollover закрывает сезон и открывает новый | pass | Production acceptance вызывает `test_arena_season_rollover`, которая исполняет реальную rollover-функцию в rollback-only subtransaction и проверяет закрытие старого/создание нового сезона; `.github/workflows/arena-season-rollover.yml` запускает проверку по cron; CI run #65 |
| Заимствование мутанта в арене отклоняется | pass | `scripts/arena-acceptance.mjs`, тест `arena_borrowed_mutant_forbidden`; CI run #62 (ожидает выполнения) |
| Регресс ТЗ2/ТЗ3 | pass | CI run #61, job Live server acceptance + Production Legendary and Mythic protection acceptance |
| Dev offline | pass | CI run #61, job Browser smoke test с `VITE_USE_SERVER=false` |
| CI и production URL | pass | CI run #63, job Deploy to Cloudflare Pages = success; Verify production URL = success (HTTP 200); Production browser smoke = success |
| RU/EN production | pass | CI run #63, job Production browser smoke: Phaser canvas, cmd-state hydration и RU/EN toggle |
