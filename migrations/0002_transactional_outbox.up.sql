-- Transactional outbox for durable, at-least-once event delivery.
-- Idempotency keys remain reserved while their outbox row exists;
-- retention/pruning is intentionally deferred to a future change.
CREATE TABLE outbox_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid,
    event_type text NOT NULL CHECK (btrim(event_type) <> ''),
    aggregate_type text NOT NULL CHECK (btrim(aggregate_type) <> ''),
    aggregate_id text NOT NULL CHECK (btrim(aggregate_id) <> ''),
    idempotency_key text NOT NULL UNIQUE CHECK (btrim(idempotency_key) <> ''),
    payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
    status text NOT NULL DEFAULT 'pending',
    attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    max_attempts integer NOT NULL DEFAULT 5 CHECK (max_attempts > 0),
    next_attempt_at timestamptz NOT NULL DEFAULT now(),
    locked_at timestamptz,
    locked_by text,
    last_error text,
    created_at timestamptz NOT NULL DEFAULT now(),
    processed_at timestamptz,
    CONSTRAINT chk_outbox_status CHECK (
        status IN ('pending', 'processing', 'succeeded', 'failed', 'dead_letter')
    ),
    CONSTRAINT chk_outbox_lease_state CHECK (
        (status = 'processing' AND locked_at IS NOT NULL AND locked_by IS NOT NULL AND btrim(locked_by) <> '')
        OR (status <> 'processing' AND locked_at IS NULL AND locked_by IS NULL)
    ),
    CONSTRAINT chk_outbox_processed_at CHECK (
        (status = 'succeeded') = (processed_at IS NOT NULL)
    )
);

CREATE INDEX idx_outbox_events_claimable
    ON outbox_events (next_attempt_at, created_at)
    WHERE status IN ('pending', 'failed');

CREATE INDEX idx_outbox_events_stale_lease
    ON outbox_events (locked_at)
    WHERE status = 'processing';
