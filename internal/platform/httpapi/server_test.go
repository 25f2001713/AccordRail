package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/Raizeo/AccordRail/internal/platform/metrics"
)

type stubPinger struct {
	err error
}

func (s stubPinger) Ping(context.Context) error {
	return s.err
}

func TestHealthz(t *testing.T) {
	srv := NewServer(stubPinger{})
	req := httptest.NewRequest(http.MethodGet, "/healthz", nil)
	rec := httptest.NewRecorder()

	srv.Handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("GET /healthz status = %d, want %d", rec.Code, http.StatusOK)
	}
	if ct := rec.Header().Get("Content-Type"); !strings.HasPrefix(ct, "application/json") {
		t.Fatalf("Content-Type = %q, want application/json prefix", ct)
	}
	if got := rec.Header().Get("X-Content-Type-Options"); got != "nosniff" {
		t.Fatalf("X-Content-Type-Options = %q, want nosniff", got)
	}
	var body map[string]string
	if err := json.NewDecoder(rec.Body).Decode(&body); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if body["status"] != "ok" {
		t.Fatalf("status = %q, want ok", body["status"])
	}
}

func TestReadyz(t *testing.T) {
	tests := []struct {
		name       string
		pinger     Pinger
		wantCode   int
		wantStatus string
	}{
		{name: "ready", pinger: stubPinger{}, wantCode: http.StatusOK, wantStatus: "ready"},
		{name: "ping error", pinger: stubPinger{err: errors.New("connection refused")}, wantCode: http.StatusServiceUnavailable, wantStatus: "not_ready"},
		{name: "nil pinger", pinger: nil, wantCode: http.StatusServiceUnavailable, wantStatus: "not_ready"},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			srv := NewServer(tc.pinger)
			req := httptest.NewRequest(http.MethodGet, "/readyz", nil)
			rec := httptest.NewRecorder()

			srv.Handler.ServeHTTP(rec, req)

			if rec.Code != tc.wantCode {
				t.Fatalf("GET /readyz status = %d, want %d", rec.Code, tc.wantCode)
			}
			var body map[string]string
			if err := json.NewDecoder(rec.Body).Decode(&body); err != nil {
				t.Fatalf("decode response: %v", err)
			}
			if body["status"] != tc.wantStatus {
				t.Fatalf("body status = %q, want %q", body["status"], tc.wantStatus)
			}
		})
	}
}

func TestRequestIDMiddleware(t *testing.T) {
	tests := []struct {
		name   string
		input  string
		wantID string
	}{
		{name: "valid correlation id", input: "req-123_abc.456:789", wantID: "req-123_abc.456:789"},
		{name: "empty header", input: "", wantID: ""},
		{name: "too long", input: strings.Repeat("a", 129), wantID: ""},
		{name: "max length", input: strings.Repeat("a", 128), wantID: strings.Repeat("a", 128)},
		{name: "rejects spaces and punctuation", input: "bad id; drop", wantID: ""},
		{name: "rejects non-ascii", input: "req-é", wantID: ""},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			srv := NewServer(stubPinger{})
			req := httptest.NewRequest(http.MethodGet, "/healthz", nil)
			if tc.input != "" {
				req.Header.Set("X-Request-ID", tc.input)
			}
			rec := httptest.NewRecorder()

			srv.Handler.ServeHTTP(rec, req)

			if got := rec.Header().Get("X-Request-ID"); got != tc.wantID {
				t.Fatalf("X-Request-ID = %q, want %q", got, tc.wantID)
			}
		})
	}
}

func TestMetricsEndpointEnabled(t *testing.T) {
	reg := metrics.NewRegistry()
	srv := NewServerWithOptions(stubPinger{}, Options{MetricsEnabled: true, Metrics: reg})

	// Trigger /healthz (200), /readyz with failing pinger would be 503 (covered below),
	// and an unmatched raw path with a forbidden ID + request ID header.
	hReq := httptest.NewRequest(http.MethodGet, "/healthz", nil)
	hReq.Header.Set("X-Request-ID", "req-sensitive-id-123")
	hRec := httptest.NewRecorder()
	srv.Handler.ServeHTTP(hRec, hReq)
	if hRec.Code != http.StatusOK {
		t.Fatalf("GET /healthz status = %d, want 200", hRec.Code)
	}

	rawPath := "/api/v1/organizations/org-secret-999/events/evt-secret-888"
	uReq := httptest.NewRequest(http.MethodGet, rawPath, nil)
	uRec := httptest.NewRecorder()
	srv.Handler.ServeHTTP(uRec, uReq)
	if uRec.Code != http.StatusNotFound {
		t.Fatalf("GET unmatched status = %d, want 404", uRec.Code)
	}

	// Scrape /metrics twice to confirm scrapes are not counted as HTTP traffic.
	var body string
	for i := 0; i < 2; i++ {
		mReq := httptest.NewRequest(http.MethodGet, "/metrics", nil)
		mRec := httptest.NewRecorder()
		srv.Handler.ServeHTTP(mRec, mReq)
		if mRec.Code != http.StatusOK {
			t.Fatalf("GET /metrics status = %d, want 200", mRec.Code)
		}
		if got := mRec.Header().Get("Content-Type"); got != metrics.ContentType {
			t.Fatalf("Content-Type = %q, want %q", got, metrics.ContentType)
		}
		body = mRec.Body.String()
	}

	want := []string{
		`accordrail_http_requests_total{method="GET",route="/healthz",status_class="2xx"} 1`,
		`accordrail_http_request_duration_seconds_count{method="GET",route="/healthz",status_class="2xx"} 1`,
		`accordrail_http_requests_total{method="GET",route="unmatched",status_class="4xx"} 1`,
	}
	for _, s := range want {
		if !strings.Contains(body, s) {
			t.Errorf("metrics output missing %q\nGot:\n%s", s, body)
		}
	}

	// Scrapes must not appear in request counters.
	if strings.Contains(body, `route="/metrics"`) {
		t.Fatalf("metrics output should exclude /metrics scrape requests:\n%s", body)
	}
	// Forbidden identifiers and raw paths must never appear as labels.
	for _, forbidden := range []string{rawPath, "org-secret-999", "evt-secret-888", "req-sensitive-id-123"} {
		if strings.Contains(body, forbidden) {
			t.Fatalf("metrics output leaked forbidden value %q:\n%s", forbidden, body)
		}
	}
}

func TestMetricsEndpointRecordsReadyzStatusClass(t *testing.T) {
	reg := metrics.NewRegistry()
	srv := NewServerWithOptions(stubPinger{err: errors.New("db down")}, Options{MetricsEnabled: true, Metrics: reg})

	req := httptest.NewRequest(http.MethodGet, "/readyz", nil)
	rec := httptest.NewRecorder()
	srv.Handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("GET /readyz status = %d, want 503", rec.Code)
	}

	out := reg.Expose()
	if !strings.Contains(out, `accordrail_http_requests_total{method="GET",route="/readyz",status_class="5xx"} 1`) {
		t.Fatalf("expected 5xx status_class for failed /readyz:\n%s", out)
	}
	if strings.Contains(out, "db down") {
		t.Fatalf("error message leaked into metrics output:\n%s", out)
	}
}

func TestMetricsEndpointDisabled(t *testing.T) {
	reg := metrics.NewRegistry()
	srv := NewServerWithOptions(stubPinger{}, Options{MetricsEnabled: false, Metrics: reg})

	req := httptest.NewRequest(http.MethodGet, "/metrics", nil)
	rec := httptest.NewRecorder()
	srv.Handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusNotFound {
		t.Fatalf("GET /metrics when disabled status = %d, want 404", rec.Code)
	}
	if strings.Contains(rec.Body.String(), "accordrail_http_requests_total") {
		t.Fatalf("GET /metrics when disabled leaked metrics body: %s", rec.Body.String())
	}
	if reg.Expose() == "" {
		t.Fatal("expected registry Expose() to still work independently")
	}
	if strings.Contains(reg.Expose(), `accordrail_http_requests_total{`) {
		t.Fatalf("expected no HTTP requests recorded when metrics disabled:\n%s", reg.Expose())
	}
}

func TestMetricsHeadAndMethodNotAllowed(t *testing.T) {
	reg := metrics.NewRegistry()
	srv := NewServerWithOptions(stubPinger{}, Options{MetricsEnabled: true, Metrics: reg})

	// HEAD /healthz returns 200 with empty body and is recorded.
	headHealthReq := httptest.NewRequest(http.MethodHead, "/healthz", nil)
	headHealthRec := httptest.NewRecorder()
	srv.Handler.ServeHTTP(headHealthRec, headHealthReq)
	if headHealthRec.Code != http.StatusOK {
		t.Fatalf("HEAD /healthz status = %d, want 200", headHealthRec.Code)
	}

	// HEAD /metrics returns 200 with empty body and is excluded from HTTP metrics.
	headMetricsReq := httptest.NewRequest(http.MethodHead, "/metrics", nil)
	headMetricsRec := httptest.NewRecorder()
	srv.Handler.ServeHTTP(headMetricsRec, headMetricsReq)
	if headMetricsRec.Code != http.StatusOK {
		t.Fatalf("HEAD /metrics status = %d, want 200", headMetricsRec.Code)
	}
	if got := headMetricsRec.Header().Get("Content-Type"); got != metrics.ContentType {
		t.Fatalf("HEAD /metrics Content-Type = %q, want %q", got, metrics.ContentType)
	}
	if headMetricsRec.Body.Len() != 0 {
		t.Fatalf("HEAD /metrics body length = %d, want 0", headMetricsRec.Body.Len())
	}

	// POST /metrics returns 405 and IS counted as an HTTP request.
	postMetricsReq := httptest.NewRequest(http.MethodPost, "/metrics", nil)
	postMetricsRec := httptest.NewRecorder()
	srv.Handler.ServeHTTP(postMetricsRec, postMetricsReq)
	if postMetricsRec.Code != http.StatusMethodNotAllowed {
		t.Fatalf("POST /metrics status = %d, want 405", postMetricsRec.Code)
	}

	out := reg.Expose()
	want := []string{
		`accordrail_http_requests_total{method="HEAD",route="/healthz",status_class="2xx"} 1`,
		`accordrail_http_requests_total{method="POST",route="unmatched",status_class="4xx"} 1`,
	}
	for _, s := range want {
		if !strings.Contains(out, s) {
			t.Errorf("metrics output missing %q\nGot:\n%s", s, out)
		}
	}
	if strings.Contains(out, `route="/metrics"`) {
		t.Fatalf("HEAD /metrics scrape should be excluded from HTTP metrics:\n%s", out)
	}
}

func TestStatusRecorderUnwrapAndFirstWriteHeader(t *testing.T) {
	base := httptest.NewRecorder()
	sr := &statusRecorder{ResponseWriter: base, status: http.StatusOK}

	if sr.Unwrap() != base {
		t.Fatal("Unwrap() did not return underlying ResponseWriter")
	}

	sr.WriteHeader(http.StatusCreated)
	sr.WriteHeader(http.StatusInternalServerError)
	if sr.status != http.StatusCreated {
		t.Fatalf("recorded status = %d, want first status %d", sr.status, http.StatusCreated)
	}

	// Implicit 200 OK when Write is called before WriteHeader.
	base2 := httptest.NewRecorder()
	sr2 := &statusRecorder{ResponseWriter: base2, status: http.StatusOK}
	if _, err := sr2.Write([]byte("ok")); err != nil {
		t.Fatalf("Write() error = %v", err)
	}
	sr2.WriteHeader(http.StatusBadRequest)
	if sr2.status != http.StatusOK {
		t.Fatalf("recorded status after implicit Write = %d, want %d", sr2.status, http.StatusOK)
	}
}
