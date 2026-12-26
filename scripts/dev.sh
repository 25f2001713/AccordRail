#!/usr/bin/env bash
set -euo pipefail

go run ./services/api &
api_pid=$!
go run ./services/worker &
worker_pid=$!
(cd apps/web && npm run dev) &
web_pid=$!

cleanup() {
  kill "$api_pid" "$worker_pid" "$web_pid" 2>/dev/null || true
  wait "$api_pid" "$worker_pid" "$web_pid" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

wait -n "$api_pid" "$worker_pid" "$web_pid"
