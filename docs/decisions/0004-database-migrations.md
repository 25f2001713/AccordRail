# ADR-0004: Ordered SQL migration strategy

- **Status:** Accepted
- **Date:** 2026-12-26
- **Decision owners:** AccordRail maintainers

## Context

Schema changes must be versioned, reviewable, repeatable, and safe under application rollout.

## Decision

Keep ordered `.up.sql` and `.down.sql` files in `migrations/`. The Go migration runner embeds them, applies each in a PostgreSQL transaction, and records applied filenames in a migration ledger. Every migration should include a rollback file, although production recovery must not assume rollback is safe after data changes.

## Alternatives considered

Manual production DDL was rejected. A separate migration service was not justified for the current module size.

## Consequences

Migrations are part of the same reviewed codebase and run through `make migrate-up`/`make migrate-down`. The current runner is intentionally small; locking, long-running migration policy, and operational rollout controls remain necessary before production.

## Validation required

Before production, test concurrent invocation and rollback behaviour against a supported PostgreSQL version and establish backup/restore procedures.
