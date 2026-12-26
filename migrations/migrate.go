package migrations

import (
	"context"
	"embed"
	"fmt"
	"io/fs"
	"sort"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed *.sql
var files embed.FS

// Up applies each unapplied, ordered SQL migration in its own transaction.
func Up(ctx context.Context, pool *pgxpool.Pool) error {
	if _, err := pool.Exec(ctx, `CREATE TABLE IF NOT EXISTS accordrail_schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`); err != nil {
		return fmt.Errorf("create migration ledger: %w", err)
	}
	entries, err := fs.Glob(files, "*.up.sql")
	if err != nil {
		return fmt.Errorf("list migrations: %w", err)
	}
	sort.Strings(entries)
	for _, name := range entries {
		body, err := files.ReadFile(name)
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
		if err == nil && !applied {
			_, err = tx.Exec(ctx, `INSERT INTO accordrail_schema_migrations (version) VALUES ($1)`, name)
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
	var version string
	err := pool.QueryRow(ctx, `SELECT version FROM accordrail_schema_migrations ORDER BY version DESC LIMIT 1`).Scan(&version)
	if err != nil {
		return fmt.Errorf("find latest migration: %w", err)
	}
	base := strings.TrimSuffix(version, ".up.sql")
	downName := strings.TrimSuffix(base, ".sql") + ".down.sql"
	body, err := files.ReadFile(downName)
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
	if _, err := tx.Exec(ctx, `DELETE FROM accordrail_schema_migrations WHERE version = $1`, version); err != nil {
		_ = tx.Rollback(ctx)
		return fmt.Errorf("remove migration record %s: %w", version, err)
	}
	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit rollback %s: %w", version, err)
	}
	return nil
}
