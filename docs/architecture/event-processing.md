# Event processing architecture

The product needs durable coordination for retries, duplicate delivery, partial failures, and process restarts. The intended first implementation is PostgreSQL-backed and uses a transactional outbox; no broker or workflow engine is currently justified.

## Intended write and delivery flow

1. In one PostgreSQL transaction, persist the business state change and an outbox event.
2. A worker claims eligible rows using a concurrency-safe lease or `FOR UPDATE SKIP LOCKED` pattern.
3. A consumer applies the operation idempotently and records delivery/processing outcome.
4. Retry transient failures with bounded backoff; retain terminal failures for operator review.
5. External consumers deduplicate with stable event IDs and source references.

Business state and outbox insertion must commit together. Processing is at least once; exactly-once external effects are not assumed. External handoffs need idempotency keys and explicit reconciliation of uncertain outcomes.

## Per-aggregate ordering

Claiming and stale-lease reclamation preserve per-aggregate order without serializing unrelated aggregates:

- An aggregate stream is scoped by `(aggregate_type, aggregate_id, organization_id)` using null-safe comparison (`IS NOT DISTINCT FROM`) so `NULL` organization events only order against other `NULL` organization events for the same aggregate.
- Among rows visible to a claim, events within an aggregate stream are ordered by `(created_at, id)` ascending, giving a deterministic tie-break when multiple events share the same timestamp (for example, events inserted in one transaction). This is a deterministic order for visible rows. It cannot establish commit order across concurrent producers or anticipate uncommitted events.
- Both stale-lease reclamation and due event claiming exclude a candidate row when any earlier nonterminal row (`pending`, `failed`, or `processing`, including rows whose `next_attempt_at` is in the future or whose lease is still active) exists in the same aggregate stream.
- Only terminal states (`succeeded` and `dead_letter`) release the next event in the aggregate stream. The claim transaction runs a bounded dead-letter sweep for expired, exhausted leases first so a dead-lettered head releases its successor in the same transaction.
- Sweep, reclaim, and due claim queries use `FOR UPDATE ... SKIP LOCKED` (specifically `FOR UPDATE OF e SKIP LOCKED` for candidate selection) and deterministic `id ASC` tie-breaks so independent aggregates remain claimable concurrently even when another aggregate's head row is locked.
- Partial index `idx_outbox_events_nonterminal_aggregate_order` on `(aggregate_type, aggregate_id, organization_id, created_at, id) WHERE status IN ('pending', 'failed', 'processing')` supports the nonterminal head-of-line check.
- `idempotency_key` deduplication, bounded batch/sweep limits, and optimistic lease fencing on `(id, status = 'processing', locked_by, attempts)` remain enforced.

## Current status

The repository includes the PostgreSQL outbox schema (`migrations/0002_transactional_outbox.up.sql`, `migrations/0003_outbox_aggregate_ordering.up.sql`), the store and worker claim loop (`internal/workflow/outbox`), and worker process wiring (`services/worker`). No domain producers or registered event handlers exist yet. Event envelopes, retention/pruning, poison-event operational workflows, and external publication guarantees still need validation before the first producer is built.
