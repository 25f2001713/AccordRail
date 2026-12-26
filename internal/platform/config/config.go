package config

import (
	"errors"
	"net"
	"net/url"
	"os"
	"strconv"
	"strings"
)

// Config contains runtime settings shared by the API and worker.
type Config struct {
	Environment string
	HTTPAddr    string
	DatabaseURL string
	LogLevel    string
}

// Load reads environment variables and rejects invalid configuration before startup.
func Load() (Config, error) {
	cfg := Config{
		Environment: value("ACCORDRAIL_ENV", "development"),
		HTTPAddr:    value("HTTP_ADDR", ":8080"),
		DatabaseURL: strings.TrimSpace(os.Getenv("DATABASE_URL")),
		LogLevel:    strings.ToLower(value("LOG_LEVEL", "info")),
	}
	if cfg.DatabaseURL == "" {
		return Config{}, errors.New("DATABASE_URL is required")
	}
	parsed, err := url.Parse(cfg.DatabaseURL)
	if err != nil || parsed.Scheme != "postgres" && parsed.Scheme != "postgresql" || parsed.Hostname() == "" || parsed.User == nil {
		return Config{}, errors.New("DATABASE_URL must be a valid PostgreSQL URL with a host and user")
	}
	if cfg.LogLevel != "debug" && cfg.LogLevel != "info" && cfg.LogLevel != "warn" && cfg.LogLevel != "error" {
		return Config{}, errors.New("LOG_LEVEL must be debug, info, warn, or error")
	}
	host, port, err := net.SplitHostPort(cfg.HTTPAddr)
	if err != nil || host == "" && !strings.HasPrefix(cfg.HTTPAddr, ":") {
		return Config{}, errors.New("HTTP_ADDR must be a host:port address")
	}
	if port != "" {
		if _, err := strconv.Atoi(port); err != nil {
			return Config{}, errors.New("HTTP_ADDR port must be numeric")
		}
	}
	return cfg, nil
}

func value(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}
