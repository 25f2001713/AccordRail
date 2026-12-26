package logging

import (
	"log/slog"
	"os"
)

// New creates a JSON logger with a validated level.
func New(level string) *slog.Logger {
	var value slog.Level
	switch level {
	case "debug":
		value = slog.LevelDebug
	case "warn":
		value = slog.LevelWarn
	case "error":
		value = slog.LevelError
	default:
		value = slog.LevelInfo
	}
	return slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: value}))
}
