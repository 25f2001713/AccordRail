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

	// No job or outbox schema exists yet. Keep the process lifecycle ready without
	// claiming or fabricating business work until a durable processor is specified.
	logger.Info("worker started; no durable processors are configured", "environment", cfg.Environment)
	<-ctx.Done()
	logger.Info("worker shut down")
	return nil
}
