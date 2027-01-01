package outbox

import (
	"context"
	"encoding/json"
	"fmt"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

type fakeEventStore struct {
	mu          sync.Mutex
	pending     []Event
	claimCalls  int
	acked       []string
	failed      []string
	maxClaimReq int
}

func (f *fakeEventStore) ClaimBatch(ctx context.Context, workerID string, leaseDuration time.Duration, batchSize int) ([]Event, error) {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.claimCalls++
	if batchSize > f.maxClaimReq {
		f.maxClaimReq = batchSize
	}
	if len(f.pending) == 0 || batchSize <= 0 {
		return nil, nil
	}
	n := batchSize
	if n > len(f.pending) {
		n = len(f.pending)
	}
	batch := make([]Event, n)
	copy(batch, f.pending[:n])
	f.pending = f.pending[n:]
	return batch, nil
}

func (f *fakeEventStore) Ack(ctx context.Context, event Event) error {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.acked = append(f.acked, event.ID)
	return nil
}

func (f *fakeEventStore) Fail(ctx context.Context, event Event, cause error, nextAttemptAt time.Time) (Status, error) {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.failed = append(f.failed, event.ID)
	return StatusFailed, nil
}

func makeFakeEvents(n int) []Event {
	events := make([]Event, n)
	for i := 0; i < n; i++ {
		worker := "worker-test"
		events[i] = Event{
			ID:             fmt.Sprintf("ev-%d", i),
			EventType:      "test.event",
			AggregateType:  "test",
			AggregateID:    fmt.Sprintf("agg-%d", i),
			IdempotencyKey: fmt.Sprintf("idem-%d", i),
			Payload:        json.RawMessage(`{}`),
			Status:         StatusProcessing,
			Attempts:       1,
			MaxAttempts:    3,
			LockedBy:       &worker,
		}
	}
	return events
}

func TestWorkerEmptyRegistryDoesNotClaim(t *testing.T) {
	store := &fakeEventStore{pending: makeFakeEvents(3)}
	cfg := Config{
		WorkerID:       "w1",
		BatchSize:      2,
		MaxConcurrency: 2,
		PollInterval:   10 * time.Millisecond,
		LeaseDuration:  200 * time.Millisecond,
		HandlerTimeout: 100 * time.Millisecond,
		ShutdownGrace:  100 * time.Millisecond,
		Retry:          DefaultRetryPolicy(),
	}
	w, err := newWorker(store, NewRegistry(), nil, cfg)
	if err != nil {
		t.Fatalf("newWorker() error = %v", err)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 40*time.Millisecond)
	defer cancel()
	if err := w.Run(ctx); err != nil {
		t.Fatalf("Run() error = %v", err)
	}

	store.mu.Lock()
	defer store.mu.Unlock()
	if store.claimCalls != 0 {
		t.Fatalf("expected 0 ClaimBatch calls for empty registry, got %d", store.claimCalls)
	}
	if len(store.pending) != 3 {
		t.Fatalf("expected all 3 pending events untouched, got %d", len(store.pending))
	}
}

func TestWorkerBoundsConcurrency(t *testing.T) {
	store := &fakeEventStore{pending: makeFakeEvents(6)}
	reg := NewRegistry()

	var active atomic.Int32
	var maxActive atomic.Int32
	var processed atomic.Int32
	release := make(chan struct{})
	started := make(chan struct{}, 6)

	if err := reg.Register("test.event", HandlerFunc(func(ctx context.Context, event Event) error {
		cur := active.Add(1)
		for {
			prev := maxActive.Load()
			if cur <= prev || maxActive.CompareAndSwap(prev, cur) {
				break
			}
		}
		started <- struct{}{}
		<-release
		active.Add(-1)
		processed.Add(1)
		return nil
	})); err != nil {
		t.Fatalf("Register() error = %v", err)
	}

	cfg := Config{
		WorkerID:       "w1",
		BatchSize:      4,
		MaxConcurrency: 2,
		PollInterval:   5 * time.Millisecond,
		LeaseDuration:  500 * time.Millisecond,
		HandlerTimeout: 400 * time.Millisecond,
		ShutdownGrace:  400 * time.Millisecond,
		Retry:          DefaultRetryPolicy(),
	}
	w, err := newWorker(store, reg, nil, cfg)
	if err != nil {
		t.Fatalf("newWorker() error = %v", err)
	}

	ctx, cancel := context.WithCancel(context.Background())
	done := make(chan error, 1)
	go func() {
		done <- w.Run(ctx)
	}()

	<-started
	<-started
	close(release)

	deadline := time.After(2 * time.Second)
	for processed.Load() < 6 {
		select {
		case <-deadline:
			t.Fatalf("timed out waiting for 6 events, got %d", processed.Load())
		default:
			time.Sleep(5 * time.Millisecond)
		}
	}

	cancel()
	if err := <-done; err != nil {
		t.Fatalf("Run() error = %v", err)
	}
	if maxActive.Load() > 2 {
		t.Fatalf("max concurrent handlers = %d, want <= 2", maxActive.Load())
	}
	store.mu.Lock()
	defer store.mu.Unlock()
	if store.maxClaimReq > 2 {
		t.Fatalf("max ClaimBatch limit = %d, want <= 2", store.maxClaimReq)
	}
	if len(store.acked) != 6 {
		t.Fatalf("acked = %d, want 6", len(store.acked))
	}
}

func TestWorkerGracefulShutdownDrainsAndCancels(t *testing.T) {
	// 1. In-flight handler finishes within ShutdownGrace -> Ack succeeds.
	store := &fakeEventStore{pending: makeFakeEvents(1)}
	reg := NewRegistry()
	started := make(chan struct{})
	finish := make(chan struct{})

	_ = reg.Register("test.event", HandlerFunc(func(ctx context.Context, event Event) error {
		close(started)
		<-finish
		return nil
	}))

	cfg := Config{
		WorkerID:       "w1",
		BatchSize:      1,
		MaxConcurrency: 1,
		PollInterval:   5 * time.Millisecond,
		LeaseDuration:  500 * time.Millisecond,
		HandlerTimeout: 400 * time.Millisecond,
		ShutdownGrace:  200 * time.Millisecond,
		Retry:          DefaultRetryPolicy(),
	}
	w, err := newWorker(store, reg, nil, cfg)
	if err != nil {
		t.Fatalf("newWorker() error = %v", err)
	}

	ctx, cancel := context.WithCancel(context.Background())
	done := make(chan error, 1)
	go func() { done <- w.Run(ctx) }()

	<-started
	cancel()
	close(finish)
	if err := <-done; err != nil {
		t.Fatalf("Run() error = %v", err)
	}
	store.mu.Lock()
	if len(store.acked) != 1 {
		t.Fatalf("expected 1 acked event on graceful drain, got %d", len(store.acked))
	}
	store.mu.Unlock()

	// 2. Handler ignores release until context is canceled by ShutdownGrace expiry.
	store2 := &fakeEventStore{pending: makeFakeEvents(1)}
	reg2 := NewRegistry()
	started2 := make(chan struct{})
	canceled2 := make(chan struct{})

	_ = reg2.Register("test.event", HandlerFunc(func(ctx context.Context, event Event) error {
		close(started2)
		<-ctx.Done()
		close(canceled2)
		return ctx.Err()
	}))

	cfg2 := cfg
	cfg2.ShutdownGrace = 50 * time.Millisecond
	w2, err := newWorker(store2, reg2, nil, cfg2)
	if err != nil {
		t.Fatalf("newWorker() error = %v", err)
	}

	ctx2, cancel2 := context.WithCancel(context.Background())
	done2 := make(chan error, 1)
	go func() { done2 <- w2.Run(ctx2) }()

	<-started2
	cancel2()
	select {
	case <-canceled2:
	case <-time.After(1 * time.Second):
		t.Fatal("expected handler context to be canceled after ShutdownGrace")
	}
	if err := <-done2; err != nil {
		t.Fatalf("Run() error = %v", err)
	}
	store2.mu.Lock()
	if len(store2.failed) != 1 {
		t.Fatalf("expected 1 failed event after grace cancellation, got %d", len(store2.failed))
	}
	store2.mu.Unlock()
}
