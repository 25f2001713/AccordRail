package migrations

import (
	"context"
	"embed"
	"errors"
	"fmt"
	"io/fs"
	"sort"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed *.sql
var files embed.FS

func listUpMigrations(fsys fs.FS) ([]string, error) {
	entries, err := fs.Glob(fsys, "*.up.sql")
	if err != nil {
		return nil, fmt.Errorf("list migrations: %w", err)
	}
	sort.Strings(entries)
	return entries, nil
}

func downMigrationName(upName string) (string, error) {
	if !strings.HasSuffix(upName, ".up.sql") {
		return "", fmt.Errorf("invalid up migration filename %q", upName)
	}
	return strings.TrimSuffix(upName, ".up.sql") + ".down.sql", nil
}

type migrationStage int

const (
	migrationAfterExec migrationStage = iota + 1
	migrationAfterLedger
)

// Up applies each unapplied, ordered SQL migration in its own transaction.
func Up(ctx context.Context, pool *pgxpool.Pool) error {
	return up(ctx, pool, files, nil)
}

func up(ctx context.Context, pool *pgxpool.Pool, fsys fs.FS, hook func(migrationStage, string) error) error {
	if _, err := pool.Exec(ctx, `CREATE TABLE IF NOT EXISTS accordrail_schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`); err != nil {
		return fmt.Errorf("create migration ledger: %w", err)
	}
	entries, err := listUpMigrations(fsys)
	if err != nil {
		return err
	}
	for _, name := range entries {
		body, err := fs.ReadFile(fsys, name)
		if err != nil {
			return fmt.Errorf("read migration %s: %w", name, err)
		}
		tx, err := pool.Begin(ctx)
		if err != nil {
			return fmt.Errorf("begin migration %s: %w", name, err)
		}
		var applied bool
		err = tx.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM accordrail_schema_migrations WHERE version = $1)`, name).Scan(&applied)
		if err == nil && !applied {
			_, err = tx.Exec(ctx, string(body), pgx.QueryExecModeSimpleProtocol)
		}
		if err == nil && !applied && hook != nil {
			err = hook(migrationAfterExec, name)
		}
		if err == nil && !applied {
			_, err = tx.Exec(ctx, `INSERT INTO accordrail_schema_migrations (version) VALUES ($1)`, name)
		}
		if err == nil && !applied && hook != nil {
			err = hook(migrationAfterLedger, name)
		}
		if err != nil {
			_ = tx.Rollback(ctx)
			return fmt.Errorf("apply migration %s: %w", name, err)
		}
		if err := tx.Commit(ctx); err != nil {
			return fmt.Errorf("commit migration %s: %w", name, err)
		}
	}
	return nil
}

// Down executes the most recently applied migration's matching .down.sql file.
// It refuses to proceed when the migration does not provide a rollback.
func Down(ctx context.Context, pool *pgxpool.Pool) error {
	return down(ctx, pool, files, nil)
}

func down(ctx context.Context, pool *pgxpool.Pool, fsys fs.FS, hook func(migrationStage, string) error) error {
	var version string
	err := pool.QueryRow(ctx, `SELECT version FROM accordrail_schema_migrations ORDER BY version DESC LIMIT 1`).Scan(&version)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return errors.New("no applied migrations to roll back")
		}
		return fmt.Errorf("find latest migration: %w", err)
	}
	downName, err := downMigrationName(version)
	if err != nil {
		return err
	}
	body, err := fs.ReadFile(fsys, downName)
	if err != nil {
		return fmt.Errorf("migration %s has no down migration: %w", version, err)
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin rollback %s: %w", version, err)
	}
	if _, err := tx.Exec(ctx, string(body), pgx.QueryExecModeSimpleProtocol); err != nil {
		_ = tx.Rollback(ctx)
		return fmt.Errorf("rollback migration %s: %w", version, err)
	}
	if hook != nil {
		if err := hook(migrationAfterExec, version); err != nil {
			_ = tx.Rollback(ctx)
			return fmt.Errorf("rollback migration %s: %w", version, err)
		}
	}
	if _, err := tx.Exec(ctx, `DELETE FROM accordrail_schema_migrations WHERE version = $1`, version); err != nil {
		_ = tx.Rollback(ctx)
		return fmt.Errorf("remove migration record %s: %w", version, err)
	}
	if hook != nil {
		if err := hook(migrationAfterLedger, version); err != nil {
			_ = tx.Rollback(ctx)
			return fmt.Errorf("rollback migration %s: %w", version, err)
		}
	}
	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit rollback %s: %w", version, err)
	}
	return nil
}
