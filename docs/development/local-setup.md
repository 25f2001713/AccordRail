# Local development setup

## Prerequisites

- Go 1.26.8 as declared by `go.mod`.
- Node.js 20+ and npm.
- Docker Engine with Docker Compose v2.
- Make and Bash. `make dev` runs Bash and starts all three processes.

The Go module dependency and frontend packages must be downloaded once. Network or pre-populated caches are needed for that first install.

## Start infrastructure

```sh
cp .env.example .env
make db-up
make migrate-up
```

Compose exposes PostgreSQL on `localhost:5432`, MinIO S3 API on `localhost:9000`, and MinIO console on `localhost:9001`. Its credentials are local development values only. `make db-up` also runs the one-shot `minio-init` service, which creates the bucket named by `S3_BUCKET` (default `accordrail-evidence`) if it does not exist; the bucket is private and re-running `make db-up` is idempotent. Compose persists data in named volumes; `make db-down` stops containers and preserves those volumes. Removing volumes is destructive and should be done explicitly with `docker compose down -v` only when local data can be discarded.

## Install and run applications

```sh
make frontend-install
make dev
```

The API serves `http://localhost:8080/healthz` and `/readyz`. The worker currently starts and waits without processing jobs. The web shell is at `http://localhost:3000`.

For isolated processes, use `go run ./services/api`, `go run ./services/worker`, and `(cd apps/web && npm run dev)`. `make dev` runs `scripts/dev.sh`, which automatically loads `.env` when present. When starting Go executables directly, export `DATABASE_URL` in your shell or source `.env` first (`set -a && source .env && set +a`), because the Go binaries do not implicitly parse `.env` files.

## Useful commands

Run `make help`. `make check` runs backend format, test, and vet checks. `make build` compiles API, worker, and migration binaries into `bin/`. `make frontend-check` runs ESLint, TypeScript, and a production build (`make frontend-format-check` runs Prettier). `make compose-config` validates Compose syntax. `make migrate-down` rolls back only the latest migration and requires its down file.

## Current boundaries

The repository has no authentication, commercial API routes, business tables, object upload flow, or outbox processor yet. MinIO is available for later evidence work; the app does not currently use it. The first migration records only the migration foundation marker.
