package main

import (
	"context"
	"log/slog"
	"os"
	"os/signal"
	"syscall"

	"github.com/Raizeo/AccordRail/internal/platform/config"
	"github.com/Raizeo/AccordRail/internal/platform/database"
	"github.com/Raizeo/AccordRail/internal/platform/logging"
	"github.com/Raizeo/AccordRail/internal/workflow/outbox"
)

func main() {
	if err := run(); err != nil {
		slog.Error("worker stopped", "error", err)
		os.Exit(1)
	}
}

func run() error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	logger := logging.New(cfg.LogLevel)
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	pool, err := database.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer pool.Close()

	store := outbox.NewStore(pool)
	registry := outbox.NewRegistry()
	workerCfg := outbox.DefaultConfig()
	worker, err := outbox.NewWorker(store, registry, logger, workerCfg)
	if err != nil {
		return err
	}

	logger.Info("worker started",
		"environment", cfg.Environment,
		"worker_id", workerCfg.WorkerID,
		"registered_handlers", registry.Len(),
	)
	if err := worker.Run(ctx); err != nil {
		return err
	}
	logger.Info("worker shut down")
	return nil
}
