package outbox

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"sync"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

func openIntegrationPool(t *testing.T) *pgxpool.Pool {
	t.Helper()
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		if os.Getenv("CI") != "" {
			t.Fatal("DATABASE_URL is not set in CI; PostgreSQL outbox integration tests must not be skipped")
		}
		t.Skip("DATABASE_URL is not set; skipping PostgreSQL outbox integration tests")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		t.Fatalf("pgxpool.New() error = %v", err)
	}
	t.Cleanup(pool.Close)

	if err := pool.Ping(ctx); err != nil {
		t.Fatalf("pool.Ping() error = %v", err)
	}
	return pool
}

func uniqueKey(prefix string) string {
	return fmt.Sprintf("%s-%d", prefix, time.Now().UnixNano())
}

func TestEnqueueRollbackAndIdempotency(t *testing.T) {
	pool := openIntegrationPool(t)
	store := NewStore(pool)
	ctx := context.Background()
	idemKey := uniqueKey("idem-rollback")

	// 1. Atomic rollback leaves no row behind.
	tx, err := pool.Begin(ctx)
	if err != nil {
		t.Fatalf("Begin() error = %v", err)
	}
	ev := NewEvent{
		EventType:      "test.rollback",
		AggregateType:  "test",
		AggregateID:    "agg-1",
		IdempotencyKey: idemKey,
		Payload:        json.RawMessage(`{"a":1,"b":2}`),
	}
	if _, inserted, err := store.Enqueue(ctx, tx, ev); err != nil || !inserted {
		t.Fatalf("Enqueue() = (%v, %v), want (inserted=true, err=nil)", inserted, err)
	}
	if err := tx.Rollback(ctx); err != nil {
		t.Fatalf("Rollback() error = %v", err)
	}

	var count int
	if err := pool.QueryRow(ctx, `SELECT count(*) FROM outbox_events WHERE idempotency_key = $1`, idemKey).Scan(&count); err != nil {
		t.Fatalf("count query error = %v", err)
	}
	if count != 0 {
		t.Fatalf("expected rolled back event to be absent, got count=%d", count)
	}

	// 2. Commit succeeds; JSONB with different key ordering is equivalent.
	tx, err = pool.Begin(ctx)
	if err != nil {
		t.Fatalf("Begin() error = %v", err)
	}
	id1, inserted1, err := store.Enqueue(ctx, tx, ev)
	if err != nil || !inserted1 {
		t.Fatalf("Enqueue() first = (%q, %v, %v), want inserted=true", id1, inserted1, err)
	}
	t.Cleanup(func() {
		_, _ = pool.Exec(context.Background(), `DELETE FROM outbox_events WHERE id = $1`, id1)
	})

	reordered := ev
	reordered.Payload = json.RawMessage(`{"b": 2, "a": 1}`)
	id2, inserted2, err := store.Enqueue(ctx, tx, reordered)
	if err != nil || inserted2 || id2 != id1 {
		t.Fatalf("Enqueue() reordered JSONB = (%q, %v, %v), want (%q, false, nil)", id2, inserted2, err, id1)
	}

	// 3. Distinguishes NULL vs non-NULL organization_id.
	orgID := "11111111-1111-1111-1111-111111111111"
	withOrg := ev
	withOrg.OrganizationID = &orgID
	if _, _, err := store.Enqueue(ctx, tx, withOrg); !errors.Is(err, ErrIdempotencyConflict) {
		t.Fatalf("Enqueue() org NULL vs non-NULL error = %v, want ErrIdempotencyConflict", err)
	}

	// 4. Conflicting payload returns ErrIdempotencyConflict.
	conflict := ev
	conflict.Payload = json.RawMessage(`{"a":1,"b":3}`)
	if _, _, err := store.Enqueue(ctx, tx, conflict); !errors.Is(err, ErrIdempotencyConflict) {
		t.Fatalf("Enqueue() conflict error = %v, want ErrIdempotencyConflict", err)
	}
	if err := tx.Commit(ctx); err != nil {
		t.Fatalf("Commit() error = %v", err)
	}
}

func TestClaimBatchDisjointAndFencing(t *testing.T) {
	pool := openIntegrationPool(t)
	store := NewStore(pool)
	ctx := context.Background()

	prefix := uniqueKey("concurrent")
	var ids []string
	tx, err := pool.Begin(ctx)
	if err != nil {
		t.Fatalf("Begin() error = %v", err)
	}
	for i := 0; i < 4; i++ {
		id, _, err := store.Enqueue(ctx, tx, NewEvent{
			EventType:      "test.concurrent",
			AggregateType:  "test",
			AggregateID:    fmt.Sprintf("agg-%d", i),
			IdempotencyKey: fmt.Sprintf("%s-%d", prefix, i),
			Payload:        json.RawMessage(`{"ok":true}`),
			MaxAttempts:    2,
		})
		if err != nil {
			t.Fatalf("Enqueue(%d) error = %v", i, err)
		}
		ids = append(ids, id)
	}
	if err := tx.Commit(ctx); err != nil {
		t.Fatalf("Commit() error = %v", err)
	}
	t.Cleanup(func() {
		for _, id := range ids {
			_, _ = pool.Exec(context.Background(), `DELETE FROM outbox_events WHERE id = $1`, id)
		}
	})

	// Two workers claim concurrently with SKIP LOCKED; no row may be returned to both.
	var wg sync.WaitGroup
	results := make([][]Event, 2)
	errs := make([]error, 2)
	for i := 0; i < 2; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			results[idx], errs[idx] = store.ClaimBatch(ctx, fmt.Sprintf("worker-%d", idx), 30*time.Second, 2)
		}(i)
	}
	wg.Wait()

	seen := map[string]bool{}
	var stale Event
	haveStale := false
	for i, batch := range results {
		if errs[i] != nil {
			t.Fatalf("worker %d ClaimBatch() error = %v", i, errs[i])
		}
		for _, ev := range batch {
			if seen[ev.ID] {
				t.Fatalf("event %s was claimed by multiple workers concurrently", ev.ID)
			}
			seen[ev.ID] = true
			if !haveStale {
				stale = ev
				haveStale = true
			}
		}
	}
	if !haveStale {
		t.Fatal("expected at least one event to be claimed")
	}

	// Deterministically expire the lease via PostgreSQL clock (no sleep).
	if _, err := pool.Exec(ctx, `UPDATE outbox_events SET locked_at = now() - interval '1 minute' WHERE id = $1`, stale.ID); err != nil {
		t.Fatalf("expire lease error = %v", err)
	}

	reclaimed, err := store.ClaimBatch(ctx, "worker-reclaimer", 30*time.Second, 10)
	if err != nil {
		t.Fatalf("reclaim ClaimBatch() error = %v", err)
	}

	// Both Ack and Fail from the stale worker must return ErrLeaseLost.
	if err := store.Ack(ctx, stale); !errors.Is(err, ErrLeaseLost) {
		t.Fatalf("stale Ack() error = %v, want ErrLeaseLost", err)
	}
	if _, err := store.Fail(ctx, stale, errors.New("stale failure"), time.Now().UTC().Add(time.Minute)); !errors.Is(err, ErrLeaseLost) {
		t.Fatalf("stale Fail() error = %v, want ErrLeaseLost", err)
	}

	var foundReclaimed bool
	for _, ev := range reclaimed {
		if ev.ID == stale.ID {
			foundReclaimed = true
			if err := store.Ack(ctx, ev); err != nil {
				t.Fatalf("reclaimer Ack() error = %v", err)
			}
		}
	}
	if !foundReclaimed {
		t.Fatalf("expected expired event %s to be reclaimed", stale.ID)
	}
}

func TestFailRetryDeadLetterAndSweepExhausted(t *testing.T) {
	pool := openIntegrationPool(t)
	store := NewStore(pool)
	ctx := context.Background()

	// 1. Fail schedules a retry, then dead-letters on retry exhaustion.
	tx, err := pool.Begin(ctx)
	if err != nil {
		t.Fatalf("Begin() error = %v", err)
	}
	retryID, _, err := store.Enqueue(ctx, tx, NewEvent{
		EventType:      "test.retry",
		AggregateType:  "test",
		AggregateID:    "agg-retry",
		IdempotencyKey: uniqueKey("retry"),
		Payload:        json.RawMessage(`{"try":1}`),
		MaxAttempts:    2,
	})
	if err != nil {
		t.Fatalf("Enqueue() error = %v", err)
	}
	sweepID, _, err := store.Enqueue(ctx, tx, NewEvent{
		EventType:      "test.sweep",
		AggregateType:  "test",
		AggregateID:    "agg-sweep",
		IdempotencyKey: uniqueKey("sweep"),
		Payload:        json.RawMessage(`{"sweep":true}`),
		MaxAttempts:    1,
	})
	if err != nil {
		t.Fatalf("Enqueue() sweep error = %v", err)
	}
	if err := tx.Commit(ctx); err != nil {
		t.Fatalf("Commit() error = %v", err)
	}
	t.Cleanup(func() {
		_, _ = pool.Exec(context.Background(), `DELETE FROM outbox_events WHERE id IN ($1, $2)`, retryID, sweepID)
	})

	// Claim and fail first attempt -> status = failed.
	batch, err := store.ClaimBatch(ctx, "worker-retry", 30*time.Second, 10)
	if err != nil {
		t.Fatalf("ClaimBatch() error = %v", err)
	}
	var retryEv Event
	var found bool
	for _, ev := range batch {
		if ev.ID == retryID {
			retryEv = ev
			found = true
		}
	}
	if !found {
		t.Fatalf("expected retry event %s to be claimed", retryID)
	}

	nextStatus, err := store.Fail(ctx, retryEv, errors.New("temporary error"), time.Now().UTC().Add(time.Minute))
	if err != nil || nextStatus != StatusFailed {
		t.Fatalf("Fail() attempt 1 = (%q, %v), want (%q, nil)", nextStatus, err, StatusFailed)
	}

	// Make retry due immediately using DB clock, claim second attempt, fail -> dead_letter.
	if _, err := pool.Exec(ctx, `UPDATE outbox_events SET next_attempt_at = now() - interval '1 second' WHERE id = $1`, retryID); err != nil {
		t.Fatalf("update next_attempt_at error = %v", err)
	}
	batch2, err := store.ClaimBatch(ctx, "worker-retry", 30*time.Second, 10)
	if err != nil {
		t.Fatalf("ClaimBatch() 2 error = %v", err)
	}
	found = false
	for _, ev := range batch2 {
		if ev.ID == retryID {
			retryEv = ev
			found = true
		}
	}
	if !found {
		t.Fatalf("expected retry event %s to be re-claimed", retryID)
	}
	nextStatus, err = store.Fail(ctx, retryEv, errors.New("permanent error"), time.Now().UTC().Add(time.Minute))
	if err != nil || nextStatus != StatusDeadLetter {
		t.Fatalf("Fail() attempt 2 = (%q, %v), want (%q, nil)", nextStatus, err, StatusDeadLetter)
	}

	// 2. SweepExhausted moves expired exhausted lease to dead_letter.
	if _, err := pool.Exec(ctx, `
		UPDATE outbox_events
		SET status = 'processing', attempts = 1, locked_at = now() - interval '10 minutes', locked_by = 'crashed-worker'
		WHERE id = $1
	`, sweepID); err != nil {
		t.Fatalf("prepare sweep row error = %v", err)
	}

	swept, err := store.SweepExhausted(ctx, time.Now().UTC().Add(-time.Minute), 10)
	if err != nil || swept < 1 {
		t.Fatalf("SweepExhausted() = (%d, %v), want >= 1, nil", swept, err)
	}
	var status string
	if err := pool.QueryRow(ctx, `SELECT status FROM outbox_events WHERE id = $1`, sweepID).Scan(&status); err != nil {
		t.Fatalf("query sweep status error = %v", err)
	}
	if Status(status) != StatusDeadLetter {
		t.Fatalf("swept event status = %q, want %q", status, StatusDeadLetter)
	}
}
