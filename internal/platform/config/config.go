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
	Environment       string
	HTTPAddr          string
	DatabaseURL       string
	LogLevel          string
	MetricsEnabled    bool
	WorkerMetricsAddr string
}

// Load reads environment variables and rejects invalid configuration before startup.
func Load() (Config, error) {
	metricsEnabled, err := boolValue("METRICS_ENABLED", true)
	if err != nil {
		return Config{}, err
	}
	cfg := Config{
		Environment:       value("ACCORDRAIL_ENV", "development"),
		HTTPAddr:          value("HTTP_ADDR", ":8080"),
		DatabaseURL:       strings.TrimSpace(os.Getenv("DATABASE_URL")),
		LogLevel:          strings.ToLower(value("LOG_LEVEL", "info")),
		MetricsEnabled:    metricsEnabled,
		WorkerMetricsAddr: value("WORKER_METRICS_ADDR", ":9091"),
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
	if err := validateAddr("HTTP_ADDR", cfg.HTTPAddr); err != nil {
		return Config{}, err
	}
	if cfg.MetricsEnabled {
		if err := validateAddr("WORKER_METRICS_ADDR", cfg.WorkerMetricsAddr); err != nil {
			return Config{}, err
		}
	}
	return cfg, nil
}

func validateAddr(name, addr string) error {
	host, port, err := net.SplitHostPort(addr)
	if err != nil || host == "" && !strings.HasPrefix(addr, ":") {
		return errors.New(name + " must be a host:port address")
	}
	if port == "" {
		return errors.New(name + " port is required")
	}
	p, err := strconv.Atoi(port)
	if err != nil || p < 0 || p > 65535 {
		return errors.New(name + " port must be a number between 0 and 65535")
	}
	return nil
}

func boolValue(key string, fallback bool) (bool, error) {
	raw := strings.ToLower(strings.TrimSpace(os.Getenv(key)))
	if raw == "" {
		return fallback, nil
	}
	switch raw {
	case "true", "1":
		return true, nil
	case "false", "0":
		return false, nil
	default:
		return false, errors.New(key + " must be true, false, 1, or 0")
	}
}

func value(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}
