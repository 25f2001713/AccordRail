# ADR-0003: PostgreSQL as primary database

- **Status:** Accepted
- **Date:** 2026-12-26
- **Decision owners:** AccordRail maintainers

## Context

Commercial transactions need relational integrity, atomic state changes, exact numeric values, uniqueness for idempotency, and durable processing state.

## Decision

Use PostgreSQL as the primary transactional store. Keep binary evidence in object storage and store its metadata and ownership in PostgreSQL.

## Alternatives considered

Document databases and separate stores for each domain were not selected because the initial workflow benefits from relational constraints and atomic transactions.

## Consequences

The platform can enforce important invariants centrally and use transactional outbox records. Schema evolution and query performance need disciplined migrations and indexes.

## Validation required

The hosting provider, HA topology, backup objectives, and RLS use remain open operational decisions.
