package outbox

import (
	"errors"
	"regexp"
	"strings"
)

const maxLastErrorLen = 1024

var (
	// ErrIdempotencyConflict is returned when Enqueue sees an existing row with the
	// same idempotency_key but different event attributes or payload.
	ErrIdempotencyConflict = errors.New("outbox idempotency key conflict")

	// ErrLeaseLost is returned when Ack or Fail no longer owns the processing lease
	// for the event (e.g. lease expired and another worker reclaimed or dead-lettered it).
	ErrLeaseLost = errors.New("outbox processing lease lost")

	// ErrNoHandler is returned when no handler is explicitly registered for an event_type.
	ErrNoHandler = errors.New("no outbox handler registered for event type")

	// ErrInvalidEvent is returned when NewEvent fails validation before database insert.
	ErrInvalidEvent = errors.New("invalid outbox event")
)

var (
	urlCredentialsPattern = regexp.MustCompile(`(?i)\b(postgres(?:ql)?|mysql|https?)://[^\s/@]+:[^\s/@]+@`)
	secretKVPattern       = regexp.MustCompile(`(?i)\b(password|passwd|secret|token|api[_-]?key)\s*[:=]\s*[^\s,;]+`)
	bearerPattern         = regexp.MustCompile(`(?i)\bbearer\s+[A-Za-z0-9._~+/=-]+`)
	whitespacePattern     = regexp.MustCompile(`\s+`)
)

// sanitizeError converts an error into a bounded, single-line, redacted summary
// suitable for persisting in outbox_events.last_error.
func sanitizeError(err error) string {
	if err == nil {
		return ""
	}
	msg := strings.TrimSpace(err.Error())
	if msg == "" {
		return ""
	}
	msg = urlCredentialsPattern.ReplaceAllString(msg, "$1://[REDACTED]@")
	msg = secretKVPattern.ReplaceAllString(msg, "$1=[REDACTED]")
	msg = bearerPattern.ReplaceAllString(msg, "Bearer [REDACTED]")
	msg = whitespacePattern.ReplaceAllString(msg, " ")
	msg = strings.TrimSpace(msg)
	if len(msg) > maxLastErrorLen {
		return msg[:maxLastErrorLen-3] + "..."
	}
	return msg
}
