# AccordRail

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)

AccordRail is API-first commercial transaction infrastructure. It connects the terms in business agreements to obligations, execution events, evidence, reconciliation, exception resolution, and settlement handoff across independent organizations.

It complements existing ERP, accounting, banking, logistics, and contract systems rather than replacing them.

> **Project status:** Early engineering foundation (Phase 1). Operational API health/readiness endpoints, structured logging, PostgreSQL connectivity, embedded SQL migrations, and the Next.js web shell are implemented. Commercial domain modules, authentication, public transaction APIs, object-storage uploads, and background job processors are not yet implemented.

---

## Problem statement

Commercial transactions span multiple independent organizations and disconnected tools — signed agreements, purchase orders, deliveries, inspection records, invoices, dispute threads, and payment systems. Because each party maintains its own copy of events:

- Agreement terms drift from actual operational execution.
- Evidence is scattered across emails, PDFs, and vendor portals.
- Partial deliveries and price/quantity mismatches require manual investigation.
- Amendments are difficult to trace through active transactions.
- Financial approvals depend on fragmented, hard-to-audit records.

AccordRail provides a shared, traceable execution layer across the full lifecycle:

```text
Agreement -> Obligations -> Execution -> Evidence -> Reconciliation -> Exception Resolution -> Settlement Handoff
```

---

## Currently implemented features

Only the capabilities below exist in the repository today:

- **Go API executable (`services/api/`):**
  - Validated runtime configuration from environment variables (`internal/platform/config`).
  - Structured JSON logging via `log/slog` (`internal/platform/logging`).
  - PostgreSQL connection pooling via `pgx/v5` (`internal/platform/database`).
  - Operational endpoints: `GET /healthz` (liveness) and `GET /readyz` (PostgreSQL readiness check).
  - Validated `X-Request-ID` correlation-header echo middleware and `X-Content-Type-Options: nosniff`.
  - Graceful shutdown on `SIGINT`/`SIGTERM`.
- **Go worker executable (`services/worker/`):**
  - Shared configuration, structured logging, PostgreSQL connectivity, and graceful shutdown.
  - Intentionally does not claim or fabricate jobs until the durable outbox/job schema is specified.
- **SQL migration tool (`services/migrate/`, `migrations/`):**
  - Embedded ordered `.up.sql` / `.down.sql` runner with transactional application and `accordrail_schema_migrations` ledger.
  - Foundation marker migration (`0001_platform_metadata`).
- **Next.js web prototype (`apps/web/`):**
  - Public product landing page (`/`) and interactive **Demo Workspace** console (`/console/*`) covering agreements, obligations, transactions, execution events, evidence, reconciliation, settlement, counterparties, integrations/API catalog, and settings.
  - Uses fictional client-side demo data (clearly labeled) with light/dark themes, Recharts visualizations, and standalone Vercel deployment readiness. No backend database is required to preview the frontend prototype.
- **Local infrastructure & CI:**
  - Docker Compose configuration (`compose.yaml`) for PostgreSQL 17 and MinIO (local S3-compatible object storage).
  - GitHub Actions workflows for backend checks, frontend checks, `govulncheck`, and `npm audit`, plus Dependabot configuration.

For planned commercial capabilities, see the [product brief](docs/product/product-brief.md) and [core workflows](docs/product/core-workflows.md).

---

## Architecture overview

AccordRail is structured as a **modular monolith** (see [ADR 0001](docs/decisions/0001-modular-monolith.md)): one Go module, separate API/worker/migration executables, a single PostgreSQL database, S3-compatible object storage for future evidence binaries, and a Next.js frontend.

```text
  Web Client (apps/web)            External Systems (planned)
   Next.js / TypeScript             ERP / Accounting / Logistics
            |                                 |
            | HTTP/JSON                       |
            v                                 |
  +-------------------------+                 |
  | Go API (services/api)   |                 |
  |  Currently:             |                 |
  |   GET /healthz          |                 |
  |   GET /readyz           |                 |
  +-------------------------+                 |
            |                                 |
            v                                 |
  +-------------------------+     +-------------------------+
  | Platform & Domain       |     | Go Worker               |
  |  internal/platform/     |     |  (services/worker)      |
  |  internal/<domain>/     |<--->|  Lifecycle ready;       |
  |   (planned domains)     |     |  no job processors yet  |
  +-------------------------+     +-------------------------+
            |
     +------+------+
     |             |
     v             v
+----------+  +------------+
|PostgreSQL|  |   MinIO    |
| (pgx/v5) |  | (S3 API,   |
|          |  |  planned)  |
+----------+  +------------+
```

### Core design invariants

- Preserve agreement versions and historical commercial facts; never silently overwrite history.
- Enforce strict organization isolation on every scoped operation.
- Use PostgreSQL transactions and constraints for atomic invariants and idempotency.
- Never use floating-point arithmetic for money; store timestamps in UTC.
- Keep domain logic independent of HTTP transport and persistence implementations.

See [system architecture](docs/architecture/system-overview.md), [domain model](docs/architecture/domain-model.md), and [ADRs](docs/decisions/README.md).

---

## Technology stack

| Layer | Technology |
| --- | --- |
| Backend language | Go `1.26.8` (single module in `go.mod`) |
| Database driver | `github.com/jackc/pgx/v5` |
| Database | PostgreSQL `17-alpine` (local Docker Compose) |
| Object storage (local, planned use) | MinIO (S3-compatible API) |
| Frontend | Next.js `16.x`, React `19.x`, TypeScript `5.x` |
| Linting & formatting | `gofmt`, `go vet`, ESLint `9.x`, Prettier `3.x` |
| Local orchestration | Docker Compose v2, Make, Bash |
| CI & security | GitHub Actions, `govulncheck`, `npm audit`, Dependabot |

---

## Repository structure

```text
.
├── apps/web/               # Next.js App Router frontend shell
├── services/
│   ├── api/                # Go HTTP API executable
│   ├── worker/             # Go background worker executable
│   └── migrate/            # Go CLI for SQL migrations (up / down)
├── internal/
│   ├── platform/           # Implemented: config, database, httpapi, logging
│   └── <domain>/           # Reserved directories for planned domains (empty locally)
├── migrations/             # Embedded ordered PostgreSQL SQL migrations + runner
├── packages/contracts/     # Reserved for future shared API contracts
├── infra/                  # Reserved for future deployment & monitoring configs
├── scripts/dev.sh          # Runs API, worker, and web dev servers together
├── docs/
│   ├── product/            # Product brief, requirements, core workflows
│   ├── architecture/       # System, domain, DB, security, event designs
│   ├── decisions/          # Architecture Decision Records (ADRs)
│   └── development/        # Contributor and operational guides
├── .github/                # CI/security workflows, issue/PR templates, Dependabot
├── compose.yaml            # Local PostgreSQL and MinIO services
├── Makefile                # Standard developer commands
└── .env.example            # Template for local environment variables
```

---

## Prerequisites

- **Go** `1.26.8` (as declared in `go.mod`)
- **Node.js** `20+` and **npm**
- **Docker Engine** with **Docker Compose v2**
- **Make** and **Bash**

---

## Installation & local development

1. **Clone the repository** (or your fork):

   ```sh
   git clone https://github.com/Raizeo/AccordRail.git
   cd AccordRail
   ```

2. **Create your local environment file**:

   ```sh
   cp .env.example .env
   ```

3. **Start local PostgreSQL and MinIO**:

   ```sh
   make db-up
   ```

4. **Apply database migrations**:

   ```sh
   make migrate-up
   ```

5. **Install frontend dependencies**:

   ```sh
   make frontend-install
   ```

6. **Start the API, worker, and web app together**:

   ```sh
   make dev
   ```

   - API: `http://localhost:8080` (`GET /healthz`, `GET /readyz`)
   - Web app: `http://localhost:3000`
   - MinIO S3 API: `http://localhost:9000` (console: `http://localhost:9001`)

`scripts/dev.sh` automatically loads `.env` if present. To stop local containers while preserving data volumes, run `make db-down`.

> **Note:** When running individual Go binaries directly (e.g. `go run ./services/api`), export `DATABASE_URL` in your shell or source `.env` first (`set -a && source .env && set +a`). The Go executables do not implicitly parse `.env` files.

See [local setup](docs/development/local-setup.md) for troubleshooting and isolated service commands.

---

## Environment variables

All variables are defined in [`.env.example`](.env.example). Local values are for development only — never commit `.env` or real credentials.

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `ACCORDRAIL_ENV` | No | `development` | Runtime environment label logged at startup |
| `HTTP_ADDR` | No | `:8080` | Bind address (`host:port`) for the Go HTTP API |
| `DATABASE_URL` | **Yes** | *(none in app)* | PostgreSQL connection URL (`postgres://` or `postgresql://` with host and user) |
| `LOG_LEVEL` | No | `info` | Structured JSON log level: `debug`, `info`, `warn`, or `error` |
| `POSTGRES_DB` | No | `accordrail` | Database name for local Docker Compose |
| `POSTGRES_USER` | No | `accordrail` | Database user for local Docker Compose |
| `POSTGRES_PASSWORD` | No | `accordrail-local-only` | Database password for local Docker Compose |
| `POSTGRES_PORT` | No | `5432` | Host port mapped to PostgreSQL |
| `S3_ENDPOINT` | No | `http://localhost:9000` | S3-compatible object storage endpoint (planned evidence use) |
| `S3_REGION` | No | `us-east-1` | S3 region (planned evidence use) |
| `S3_BUCKET` | No | `accordrail-evidence` | Target bucket name (planned evidence use) |
| `S3_ACCESS_KEY_ID` | No | `accordrail-local` | MinIO root user / local S3 access key |
| `S3_SECRET_ACCESS_KEY` | No | `accordrail-local-secret-change-me` | MinIO root password / local S3 secret key |
| `S3_FORCE_PATH_STYLE` | No | `true` | Path-style addressing for MinIO compatibility |
| `MINIO_PORT` | No | `9000` | Host port mapped to MinIO S3 API |
| `MINIO_CONSOLE_PORT` | No | `9001` | Host port mapped to MinIO web console |
| `NEXT_PUBLIC_API_BASE_URL` | No | `http://localhost:8080` | Browser-visible API base URL for future frontend API calls |

---

## Usage examples

Check API liveness:

```sh
curl -i http://localhost:8080/healthz
```

Expected response:

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
X-Content-Type-Options: nosniff

{"status":"ok"}
```

Check database readiness with a correlation ID:

```sh
curl -i -H "X-Request-ID: smoke-check-001" http://localhost:8080/readyz
```

Expected response when PostgreSQL is reachable:

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
X-Content-Type-Options: nosniff
X-Request-ID: smoke-check-001

{"status":"ready"}
```

Manage migrations:

```sh
make migrate-up     # Apply pending .up.sql migrations
make migrate-down   # Roll back the most recently applied migration
```

---

## Testing & verification

Run `make help` to see all targets. Standard checks:

```sh
make check                 # Backend: gofmt check, go test ./..., go vet ./...
make build                 # Build API, worker, and migrate binaries into bin/
make frontend-check        # Frontend: ESLint, TypeScript typecheck, production build
make frontend-format-check # Frontend: Prettier formatting check
make compose-config        # Validate compose.yaml
```

No PostgreSQL instance is required for the current unit test suite (`internal/platform/config`, `internal/platform/httpapi`, `internal/platform/logging`, and `migrations`).

---

## Roadmap

Implementation follows the phased sequence in [system architecture](docs/architecture/system-overview.md):

| Phase | Scope | Status |
| --- | --- | --- |
| 1. Foundation | Go module, config, PostgreSQL pool, migrations, logging, health/readiness, web shell | **In progress / largely complete** |
| 2. Organization & Identity | Organizations, users, memberships, auth, tenant authorization, counterparties | Planned |
| 3. Agreements & Transactions | Versioned agreements, structured terms, transaction lifecycle | Planned |
| 4. Obligations & Workflow | Obligation generation, milestones, durable outbox worker | Planned |
| 5. Evidence & Reconciliation | Object storage uploads, invoices, deterministic exact-decimal reconciliation | Planned |
| 6. Disputes & Settlement | Discrepancy resolution, approvals, idempotent settlement handoff | Planned |
| 7. Web Workspace & Integrations | Interactive UI flows, external adapters, observability, deployment hardening | Planned |

---

## Contributing & SWoC 2027

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) before opening a pull request.

### Getting started for SWoC 2027 contributors

1. Browse open issues labeled [`SWOC-2027`](https://github.com/Raizeo/AccordRail/labels/SWOC-2027).
2. Filter by difficulty: `easy` (great with `good first issue`), `medium`, or `hard`.
3. Filter by area: `backend`, `frontend`, `infrastructure`, `security`, `devops`, `documentation`, or `testing`.
4. Read the issue's **Acceptance criteria** and **Contributor guidance**, then comment on the issue to ask clarifying questions or request assignment before starting work.
5. Fork the repo, create a branch (`feat/...`, `fix/...`, `docs/...`, `test/...`, `chore/...`), run the required checks, and open a pull request using the repository template.

For security vulnerabilities, **do not** open a public issue — see [SECURITY.md](SECURITY.md).

---

## License

AccordRail is licensed under the [Apache License 2.0](LICENSE).

Under the terms of the Apache License 2.0, **commercial use, modification, distribution, and private use** are permitted, subject to the license conditions (including preserving license and attribution notices and providing no warranty or liability). Please refer to the [`LICENSE`](LICENSE) file for the complete, binding terms.

Third-party dependencies remain subject to their own respective licenses.
