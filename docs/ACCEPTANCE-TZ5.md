# MUTANTS — приёмка ТЗ №5

Статусы отражают только проверки с подтверждённым доказательством. Production acceptance выполнена в GitHub Actions run [#117](https://github.com/Deemka1/Mutants/actions/runs/52533444507) (commit `df3f59bed8fa37f8585e05b6d130ed55fe386a9f`). Все ссылки на job ниже относятся к этому run.

| Критерий | Статус | Доказательство |
|---|---|---|
| DECISIONS: исправлены переносы D-031–D-034; D-035–D-037 добавлены, D-001–D-034 не переписаны | pass | GitHub main: `docs/DECISIONS.md`, таблица проверена после коммита `ff19ec75` |
| Миграции кланов, босса, биржи и атомарного consume grant применены | pass | Supabase `schema_migrations`: `20261229130601`, `20261229130851`, `20261229131359`; run #117, job **verify-and-deploy**, шаг Link Supabase and apply migrations: remote database up to date |
| Клан создаётся, участник вступает/выходит, приглашение принимается | pass | run #117, job **verify-and-deploy**, шаг **Production clan and borrowing acceptance**; `scripts/social-acceptance.mjs`: create, join, invite/accept, leave |
| Роли leader/officer/member и kick/promote соблюдают ограничения | pass | run #117, job **verify-and-deploy**, **Production clan and borrowing acceptance**; `scripts/social-acceptance.mjs`: promote officer, demote member, kick |
| Contribute меняет contribution и clans.score; повторный request_id не дублирует списание | pass | run #117, job **verify-and-deploy**, **Production clan and borrowing acceptance**; `scripts/social-acceptance.mjs`: contribution replay совпадает, баланс essence 475 после списания 25, clan score не меньше 25 |
| Клановый босс: общий HP уменьшается, лимит атак/день, claim один раз по вкладу | pass | run #117, job **verify-and-deploy**, **Production clan and borrowing acceptance**; `scripts/social-acceptance.mjs`: shared HP decreases, четвёртая атака отклонена daily limit, повторный claim отклонён, доля участника проверена |
| Заимствование в PvE занимает один слот; grant consumed; владелец получает фиксированную долю | pass | run #117, job **verify-and-deploy**, **Production clan and borrowing acceptance**; `scripts/social-acceptance.mjs`: слот 2, consumed=true, повторное использование запрещено, owner share 70% (оплата 100) |
| Клановое заимствование: запрос, одобрение, одноразовое использование и contribution владельцу | pass | run #117, job **verify-and-deploy**, **Production clan and borrowing acceptance**; `scripts/social-acceptance.mjs`: request/approve, borrowed clan boss attack, consumed=true, повторный дневной запрос отклонён, contribution владельца проверен |
| Биржа: list/rent/unlist, запрет своего мутанта, верхняя граница цены, cooldown и дневной лимит | pass | run #117, job **verify-and-deploy**, **Production clan and borrowing acceptance**; `scripts/social-acceptance.mjs`: list/rent/unlist, own mutant rejected, price 1001 rejected, rental cooldown и daily rent limit проверены; валидные цены 10/20 приняты |
| Рейтинговая арена отклоняет borrow grant | pass | run #117, job **verify-and-deploy**, **Production clan and borrowing acceptance**; `scripts/social-acceptance.mjs`: `cmd-arena-battle` с borrow grant отклонён. Дополнительно **Production arena acceptance** проверяет запрет borrowed mutant в defense |
| Все товары arena shop: high_dna, gene_guarantee, gene_fragments, arena_skin | pass | run #117, job **verify-and-deploy**, шаг **Production arena acceptance**; `scripts/arena-acceptance.mjs`: все четыре покупки списывают tokens и выдают ожидаемую награду |
| Серверная регрессия и idempotency основных сценариев ТЗ2–ТЗ4 | pass | run #117, job **verify-and-deploy**, шаг **Live server acceptance**; `scripts/server-acceptance.mjs`: state reload, buy/quest/squad/accelerate idempotency, server battle, leaderboard, merge/buffer, DNA lab, talents, boss progression, quest, lock/disassemble/shop |
| Отдельная проверка dev offline | not-tested | В run #117 нет отдельного шага/лога dev offline acceptance |
| Новые Edge Functions требуют JWT | pass | `supabase/config.toml`: все 20 новых `cmd-clan-*` / `cmd-bourse-*` endpoint имеют `verify_jwt=true` |
| Production Deploy и production URL HTTP 200; HTML и JS entry отдаются | pass | run #117, job **verify-and-deploy**, шаги **Deploy to Cloudflare Pages** и **Verify production URL**; лог: Deployment complete, Production HTTP status: 200, JS content-type application/javascript |
| RU/EN переключатель и production arena screen гидратируют состояние | pass | run #117, job **verify-and-deploy**, **Production browser smoke**; `scripts/production-browser-smoke.mjs`: RU/EN toggle и `cmd-arena-state` HTTP 200 |
| Production browser smoke отдельно открывает экраны клана, босса и биржи | not-tested | Smoke #117 проверяет арену, но не открывает и не гидратирует экраны clan/boss/bourse отдельно. HTTP 200 главной страницы и JS bundle не доказывает прохождение этих экранов |
| Throwaway users и тестовые кланы/данные server/social/arena acceptance удалены | pass | run #117, job **verify-and-deploy**: после `scripts/server-acceptance.mjs`, `scripts/arena-acceptance.mjs`, `scripts/social-acceptance.mjs` в логах есть `throwaway account cleanup passed`; их `finally` удаляют auth users, проверяют отсутствие profiles; social cleanup удаляет созданные кланы, arena cleanup удаляет fixture season |
| Удаление гостя Production browser smoke | not-tested | Скрипт содержит cleanup в `finally`, но лог #117 не содержит отдельного подтверждения удаления/проверки профиля этого гостя |

## Известные ограничения / осознанно не проверено

- Конкурентные запросы и реальные гонки на общем HP-пуле, аренде и consume grant не проверялись нагрузочным/параллельным тестом.
- Production browser smoke не открывает экраны клана, босса и биржи; их отдельная UI-гидратация остаётся not-tested.
- Dev offline acceptance отдельно не запускалась.
- Для browser-smoke гостя скрипт предусматривает удаление в `finally`, но отдельной строки подтверждения в логе run #117 нет.
- Новый UI использует простые диалоги ввода ID/названий; полноценный UX-поиск кланов и фильтры биржи не входят в этот этап.
- Реальная недельная смена цикла проверяется по времени жизни цикла; production-сезон/цикл вручную не форсируется.
