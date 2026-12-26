# Database architecture

PostgreSQL is the transactional source of truth for commercial state, metadata, audit records, and (once implemented) the transactional outbox. Object bytes belong in S3-compatible storage; PostgreSQL keeps ownership, provenance, content hash, and object reference metadata.

## Integrity and tenancy

Use explicit organization ownership, foreign keys, uniqueness constraints, and indexes based on real operations. Multi-row commercial changes use database transactions. Idempotency and external event identity use database-enforced uniqueness where appropriate. Prefer optimistic concurrency or row locking only where the operation requires it.

Application authorization is required for every organization-scoped operation. PostgreSQL Row-Level Security is a defence-in-depth option under evaluation, not an assumed replacement for application checks. See [multi-tenant authorization](multi-tenant-authorization.md).

## Money and time

Money uses PostgreSQL `NUMERIC` or integer minor units with explicit ISO currency and documented scale/rounding semantics. Go code must use exact arithmetic. Quantities carry units. Store instants as `timestamptz` in UTC and distinguish event time, record time, and processing time where the domain needs them.

## Migrations

Migrations are ordered, reviewed SQL files in `migrations/`. The current runner embeds `*.up.sql` and matching `*.down.sql` files, applies each up migration in a transaction, and records it in `accordrail_schema_migrations`. `make migrate-down` runs the matching rollback for the latest recorded migration. A domain schema should be introduced with the first explicit domain operation and constraints, not prebuilt speculatively. Production use needs an operational backup, lock, and rollback policy.
