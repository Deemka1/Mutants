# Supabase migrations

Migrations are applied in timestamp order by GitHub Actions to the dedicated MUTANTS project. The active schema migration is 20261228171627_server_foundation.sql; its version is already recorded on the remote project. Do not restore the superseded early draft migrations: their table shapes and access policies do not match the current server contract.
