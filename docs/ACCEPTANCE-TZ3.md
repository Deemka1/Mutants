# MUTANTS — приёмка ТЗ №3
| Критерий | Статус | Доказательство |
|---|---|---|
| Выбор талантов сохраняется после перезагрузки | pass | CI run #59, job Live server acceptance, лог `acceptance: talent persistence passed` |
| Таланты влияют на серверный бой | not-tested | В ТЗ №3 отдельного числового дифференциального теста не было; добавлен в ТЗ №4 как unit-тест `arena combat and playback invariants` |
| Серверный лог воспроизводится в 1×/2×/skip | not-tested | Отдельных автотестов режимов не было; добавлены в ТЗ №4 как `1x, 2x and skip preserve the same server summary` |
| Пропуск не проигрывает анимацию, итог/награды сохраняются | not-tested | Проверяется тем же playback unit-тестом; live UI визуально отдельно не проверялся |
| Босс-этап и лут | pass | CI run #59, job Live server acceptance, лог `acceptance: boss loot and progression passed` |
| Live cmd-set-squad | pass | CI run #59, job Live server acceptance, лог `acceptance: squad live idempotency passed` |
| Live cmd-accelerate | pass | CI run #59, job Live server acceptance, лог `acceptance: accelerate live idempotency passed` |
| Legendary/Mythic protection в production | pass | CI run #59, job Production Legendary and Mythic protection acceptance |
| Throwaway-аккаунт production-проверки удалён | pass | CI run #59, job Live server acceptance, лог `acceptance: throwaway account cleanup passed` |
| RU/EN и production browser smoke | pass | CI run #59, job Production browser smoke; HTTP 200 и smoke завершён |
