# Database and migrations

PostgreSQL is the transactional store. Set `DATABASE_URL` in the process environment. Local Compose uses `accordrail` as the database/user and `accordrail-local-only` as the local password, matching `.env.example`.

Add ordered `<sequence>_<description>.up.sql` and matching `.down.sql` files in `migrations/`. Keep migrations narrowly scoped, review existing-data impact, and prefer forward-compatible changes. The embedded runner applies each up file transactionally and records its filename in `accordrail_schema_migrations`. A down command reverses only the latest applied file; it must not be used as an assumed production recovery strategy.

The initial migration is a foundation marker only. Add real schema alongside domain operations, ownership rules, foreign keys, uniqueness, indexes, and integration tests. Production migration rollout needs backups and an explicit operational plan.
