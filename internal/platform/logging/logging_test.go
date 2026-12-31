package logging

import (
	"context"
	"log/slog"
	"testing"
)

func TestNewLogLevels(t *testing.T) {
	tests := []struct {
		level      string
		wantDebug  bool
		wantInfo   bool
		wantWarn   bool
		wantErrors bool
	}{
		{level: "debug", wantDebug: true, wantInfo: true, wantWarn: true, wantErrors: true},
		{level: "info", wantDebug: false, wantInfo: true, wantWarn: true, wantErrors: true},
		{level: "warn", wantDebug: false, wantInfo: false, wantWarn: true, wantErrors: true},
		{level: "error", wantDebug: false, wantInfo: false, wantWarn: false, wantErrors: true},
		{level: "unknown", wantDebug: false, wantInfo: true, wantWarn: true, wantErrors: true},
	}

	ctx := context.Background()
	for _, tc := range tests {
		t.Run(tc.level, func(t *testing.T) {
			logger := New(tc.level)
			if got := logger.Enabled(ctx, slog.LevelDebug); got != tc.wantDebug {
				t.Fatalf("debug enabled = %v, want %v", got, tc.wantDebug)
			}
			if got := logger.Enabled(ctx, slog.LevelInfo); got != tc.wantInfo {
				t.Fatalf("info enabled = %v, want %v", got, tc.wantInfo)
			}
			if got := logger.Enabled(ctx, slog.LevelWarn); got != tc.wantWarn {
				t.Fatalf("warn enabled = %v, want %v", got, tc.wantWarn)
			}
			if got := logger.Enabled(ctx, slog.LevelError); got != tc.wantErrors {
				t.Fatalf("error enabled = %v, want %v", got, tc.wantErrors)
			}
		})
	}
}
