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
	t.Setenv("METRICS_ENABLED", "")
	t.Setenv("WORKER_METRICS_ADDR", "")
	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if cfg.Environment != "development" || cfg.HTTPAddr != ":8080" || cfg.LogLevel != "info" {
		t.Fatalf("Load() defaults = %#v, want development/:8080/info", cfg)
	}
	if !cfg.MetricsEnabled || cfg.WorkerMetricsAddr != ":9091" {
		t.Fatalf("Load() metrics defaults = enabled:%v addr:%q, want true/:9091", cfg.MetricsEnabled, cfg.WorkerMetricsAddr)
	}
}

func TestLoadMetricsConfig(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgres://user:pass@localhost:5432/accordrail")

	tests := []struct {
		name        string
		enabled     string
		workerAddr  string
		wantEnabled bool
		wantAddr    string
		wantErr     bool
	}{
		{name: "explicit true", enabled: "true", workerAddr: ":9100", wantEnabled: true, wantAddr: ":9100"},
		{name: "numeric true", enabled: "1", workerAddr: "127.0.0.1:9101", wantEnabled: true, wantAddr: "127.0.0.1:9101"},
		{name: "explicit false", enabled: "false", workerAddr: "invalid-when-disabled", wantEnabled: false, wantAddr: "invalid-when-disabled"},
		{name: "numeric false", enabled: "0", workerAddr: "", wantEnabled: false, wantAddr: ":9091"},
		{name: "invalid bool", enabled: "maybe", workerAddr: ":9091", wantErr: true},
		{name: "invalid worker addr", enabled: "true", workerAddr: "not-a-port", wantErr: true},
		{name: "non-numeric worker port", enabled: "true", workerAddr: ":metrics", wantErr: true},
		{name: "empty port colon only", enabled: "true", workerAddr: ":", wantErr: true},
		{name: "empty port with host", enabled: "true", workerAddr: "localhost:", wantErr: true},
		{name: "negative port", enabled: "true", workerAddr: ":-1", wantErr: true},
		{name: "port out of range", enabled: "true", workerAddr: ":99999", wantErr: true},
		{name: "ephemeral port zero", enabled: "true", workerAddr: ":0", wantEnabled: true, wantAddr: ":0"},
		{name: "default valid port", enabled: "true", workerAddr: ":9091", wantEnabled: true, wantAddr: ":9091"},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			t.Setenv("METRICS_ENABLED", tc.enabled)
			t.Setenv("WORKER_METRICS_ADDR", tc.workerAddr)
			cfg, err := Load()
			if tc.wantErr {
				if err == nil {
					t.Fatalf("Load() error = nil for %s, want error", tc.name)
				}
				return
			}
			if err != nil {
				t.Fatalf("Load() unexpected error for %s: %v", tc.name, err)
			}
			if cfg.MetricsEnabled != tc.wantEnabled || cfg.WorkerMetricsAddr != tc.wantAddr {
				t.Fatalf("Load() = enabled:%v addr:%q, want %v/%q", cfg.MetricsEnabled, cfg.WorkerMetricsAddr, tc.wantEnabled, tc.wantAddr)
			}
		})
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
