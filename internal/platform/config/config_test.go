package config

import "testing"

func TestLoadValidConfig(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgres://user:pass@localhost:5432/accordrail?sslmode=disable")
	t.Setenv("HTTP_ADDR", ":9090")
	t.Setenv("LOG_LEVEL", "debug")
	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if cfg.HTTPAddr != ":9090" || cfg.LogLevel != "debug" {
		t.Fatalf("Load() = %#v, want configured address and log level", cfg)
	}
}

func TestLoadRequiresPostgresURL(t *testing.T) {
	t.Setenv("DATABASE_URL", "")
	if _, err := Load(); err == nil {
		t.Fatal("Load() error = nil, want missing database URL error")
	}
}

func TestLoadRejectsInvalidLogLevel(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgres://user:pass@localhost:5432/accordrail")
	t.Setenv("LOG_LEVEL", "verbose")
	if _, err := Load(); err == nil {
		t.Fatal("Load() error = nil, want invalid log level error")
	}
}

func TestLoadDefaults(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgresql://user:pass@localhost:5432/accordrail")
	t.Setenv("ACCORDRAIL_ENV", "")
	t.Setenv("HTTP_ADDR", "")
	t.Setenv("LOG_LEVEL", "")
	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if cfg.Environment != "development" || cfg.HTTPAddr != ":8080" || cfg.LogLevel != "info" {
		t.Fatalf("Load() defaults = %#v, want development/:8080/info", cfg)
	}
}

func TestLoadRejectsInvalidInputs(t *testing.T) {
	tests := []struct {
		name  string
		dbURL string
		addr  string
		level string
	}{
		{name: "mysql scheme", dbURL: "mysql://user:pass@localhost:3306/db", addr: ":8080", level: "info"},
		{name: "missing user", dbURL: "postgres://localhost:5432/db", addr: ":8080", level: "info"},
		{name: "missing host", dbURL: "postgres://user:pass@/db", addr: ":8080", level: "info"},
		{name: "invalid addr format", dbURL: "postgres://user:pass@localhost:5432/db", addr: "localhost", level: "info"},
		{name: "non-numeric port", dbURL: "postgres://user:pass@localhost:5432/db", addr: ":http", level: "info"},
		{name: "invalid log level", dbURL: "postgres://user:pass@localhost:5432/db", addr: ":8080", level: "trace"},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			t.Setenv("DATABASE_URL", tc.dbURL)
			t.Setenv("HTTP_ADDR", tc.addr)
			t.Setenv("LOG_LEVEL", tc.level)
			if _, err := Load(); err == nil {
				t.Fatalf("Load() error = nil for %s, want error", tc.name)
			}
		})
	}
}
