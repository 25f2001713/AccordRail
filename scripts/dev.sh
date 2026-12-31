#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_root"

if [[ -f .env ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "error: DATABASE_URL is not set. Run 'cp .env.example .env' or export DATABASE_URL." >&2
  exit 1
fi

if [[ ! -d apps/web/node_modules ]]; then
  echo "error: frontend dependencies are not installed. Run 'make frontend-install' first." >&2
  exit 1
fi

go run ./services/api &
api_pid=$!
go run ./services/worker &
worker_pid=$!
(cd apps/web && npm run dev) &
web_pid=$!

cleanup() {
  for pid in "$api_pid" "$worker_pid" "$web_pid"; do
    pkill -TERM -P "$pid" 2>/dev/null || true
    kill -TERM "$pid" 2>/dev/null || true
  done
  wait "$api_pid" "$worker_pid" "$web_pid" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

wait -n "$api_pid" "$worker_pid" "$web_pid"
