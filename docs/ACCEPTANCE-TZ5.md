# MUTANTS — приёмка ТЗ №5

Статусы отражают только проверки с подтверждённым доказательством. Не выполненные live-сценарии не отмечаются как pass.

| Критерий | Статус | Доказательство |
|---|---|---|
| DECISIONS: исправлены переносы D-031–D-034; D-035–D-037 добавлены, D-001–D-034 не переписаны | pass | GitHub main: `docs/DECISIONS.md`, таблица проверена после коммита `ff19ec75` |
| Миграции кланов, босса, биржи и атомарного consume grant применены | pass | Supabase `schema_migrations`: `20261229130601`, `20261229130851`, `20261229131359` |
| Клан создаётся, участник вступает/выходит, приглашение принимается | not-tested | `scripts/social-acceptance.mjs`; ожидает полного CI запуска |
| Роли leader/officer/member и kick/promote соблюдают ограничения | not-tested | `scripts/social-acceptance.mjs`; ожидает полного CI запуска |
| Contribute меняет contribution и clans.score; повторный request_id не дублирует списание | not-tested | `scripts/social-acceptance.mjs`; ожидает полного CI запуска |
| Клановый босс: общий HP уменьшается, лимит атак/день, claim один раз по вкладу | not-tested | `scripts/social-acceptance.mjs`; ожидает полного CI запуска |
| Заимствование в PvE занимает один слот; grant consumed; владелец получает фиксированную долю | not-tested | `scripts/social-acceptance.mjs`; ожидает полного CI запуска |
| Клановое заимствование: запрос, одобрение, одноразовое использование и contribution владельцу | not-tested | `scripts/social-acceptance.mjs`; ожидает полного CI запуска |
| Биржа: list/rent/unlist, запрет своего мутанта, границы цены, cooldown и дневной лимит | not-tested | `scripts/social-acceptance.mjs`; ожидает полного CI запуска |
| Рейтинговая арена отклоняет borrow grant | not-tested | `scripts/social-acceptance.mjs`; ожидает полного CI запуска |
| Все товары arena shop: high_dna, gene_guarantee, gene_fragments, arena_skin | not-tested | `scripts/arena-acceptance.mjs`; расширено live-покрытие четырёх товаров |
| Регресс ТЗ2/ТЗ3/ТЗ4, idempotency, dev offline | not-tested | `scripts/server-acceptance.mjs`, `scripts/arena-acceptance.mjs`, CI |
| Новые Edge Functions требуют JWT | pass | `supabase/config.toml`: все 20 новых `cmd-clan-*` / `cmd-bourse-*` endpoint имеют `verify_jwt=true` |
| Production Deploy и post-deploy URL | not-tested | Ожидает успешного финального run; production не объявляется готовым до проверки |
| RU/EN, новые экраны клана/босса/биржи | not-tested | `apps/client/src/i18n/dictionaries.ts`, `GameScene.ts`; требуется успешный production browser smoke |
| Throwaway users и тестовые данные очищены | not-tested | `scripts/social-acceptance.mjs` удаляет созданные аккаунты и клан в `finally`; требуется подтверждение логом |

## Известные ограничения до закрытия приёмки

- Полная проверка конкурентных запросов на общий HP-пул и гонок при аренде/consume grant ещё не заявлена как пройденная.
- Новый UI использует простые диалоги ввода ID/названий; полноценный UX-поиск кланов и фильтры биржи не входят в этот этап.
- Реальная недельная смена цикла проверяется по времени жизни цикла; production-сезон/цикл вручную не форсируется.
