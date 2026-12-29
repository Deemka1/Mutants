# MUTANTS — приёмка ТЗ №3
| Критерий | Статус | Доказательство |
|---|---|---|
| Выбор талантов сохраняется после перезагрузки | pass | CI run #67, job Live server acceptance, лог `acceptance: talent persistence passed` |
| Таланты влияют на серверный бой | pass | CI run #67, core unit-test `arena combat and playback invariants` сравнивает первый удар одного бойца при одинаковом seed без таланта и с `focus`; сервер использует тот же `simulateBattle` |
| Серверный лог воспроизводится в 1×/2×/skip | pass | CI run #67, core unit-test `1x, 2x and skip preserve the same server summary` сравнивает итог и длительность 1×/2×; skip возвращает пустой список событий |
| Пропуск не проигрывает анимацию, итог/награды сохраняются | pass | Core unit-test `1x, 2x and skip preserve the same server summary`; live UI визуально отдельно не проверялся |
| Босс-этап и лут | pass | CI run #67, job Live server acceptance, лог `acceptance: boss loot and progression passed` |
| Live cmd-set-squad | pass | CI run #67, job Live server acceptance, лог `acceptance: squad live idempotency passed` |
| Live cmd-accelerate | pass | CI run #67, job Live server acceptance, лог `acceptance: accelerate live idempotency passed` |
| Legendary/Mythic protection в production | pass | CI run #67, job Production Legendary and Mythic protection acceptance |
| Throwaway-аккаунт production-проверки удалён | pass | CI run #67, job Live server acceptance, лог `acceptance: throwaway account cleanup passed` |
| RU/EN и production browser smoke | pass | CI run #67, job Production browser smoke; HTTP 200 и smoke завершён |
