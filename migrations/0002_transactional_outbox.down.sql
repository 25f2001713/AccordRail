DROP INDEX IF EXISTS idx_outbox_events_stale_lease;
DROP INDEX IF EXISTS idx_outbox_events_claimable;
DROP TABLE IF EXISTS outbox_events;
