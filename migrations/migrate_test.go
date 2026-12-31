package migrations

import (
	"io/fs"
	"strings"
	"testing"
	"testing/fstest"
)

func TestEmbeddedMigrationsAreOrderedAndPaired(t *testing.T) {
	ups, err := listUpMigrations(files)
	if err != nil {
		t.Fatalf("listUpMigrations() error = %v", err)
	}
	if len(ups) == 0 {
		t.Fatal("expected at least one embedded up migration")
	}
	for _, up := range ups {
		down, err := downMigrationName(up)
		if err != nil {
			t.Fatalf("downMigrationName(%q) error = %v", up, err)
		}
		body, err := fs.ReadFile(files, down)
		if err != nil {
			t.Fatalf("missing matching down migration %q for %q: %v", down, up, err)
		}
		if strings.TrimSpace(string(body)) == "" {
			t.Fatalf("down migration %q is empty", down)
		}
	}
}

func TestListUpMigrationsSorting(t *testing.T) {
	fsys := fstest.MapFS{
		"0002_second.up.sql":   {Data: []byte("SELECT 1;")},
		"0001_first.up.sql":    {Data: []byte("SELECT 1;")},
		"0001_first.down.sql":  {Data: []byte("SELECT 1;")},
		"0002_second.down.sql": {Data: []byte("SELECT 1;")},
	}
	got, err := listUpMigrations(fsys)
	if err != nil {
		t.Fatalf("listUpMigrations() error = %v", err)
	}
	if len(got) != 2 || got[0] != "0001_first.up.sql" || got[1] != "0002_second.up.sql" {
		t.Fatalf("listUpMigrations() = %v, want [0001_first.up.sql 0002_second.up.sql]", got)
	}
}

func TestDownMigrationName(t *testing.T) {
	got, err := downMigrationName("0001_platform_metadata.up.sql")
	if err != nil {
		t.Fatalf("downMigrationName() error = %v", err)
	}
	if got != "0001_platform_metadata.down.sql" {
		t.Fatalf("downMigrationName() = %q, want 0001_platform_metadata.down.sql", got)
	}
	if _, err := downMigrationName("0001_platform_metadata.sql"); err == nil {
		t.Fatal("downMigrationName() error = nil for invalid suffix, want error")
	}
}
