# Event processing architecture

The product needs durable coordination for retries, duplicate delivery, partial failures, and process restarts. The intended first implementation is PostgreSQL-backed and uses a transactional outbox; no broker or workflow engine is currently justified.

## Intended write and delivery flow

1. In one PostgreSQL transaction, persist the business state change and an outbox event.
2. A worker claims eligible rows using a concurrency-safe lease or `FOR UPDATE SKIP LOCKED` pattern.
3. A consumer applies the operation idempotently and records delivery/processing outcome.
4. Retry transient failures with bounded backoff; retain terminal failures for operator review.
5. External consumers deduplicate with stable event IDs and source references.

Business state and outbox insertion must commit together. Processing is at least once; exactly-once external effects are not assumed. External handoffs need idempotency keys and explicit reconciliation of uncertain outcomes.

The current repository has no outbox schema, event contract, worker claim loop, or consumers. These are implementation requirements, not current capabilities. Event envelopes, retention, ordering, poison-event handling, and external publication guarantees need validation before the first producer is built.
