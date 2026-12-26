# AccordRail

AccordRail is API-first commercial transaction infrastructure. It connects the terms in business agreements to obligations, execution, evidence, reconciliation, exception resolution, and settlement handoff across independent organizations.

The platform coordinates with existing ERP, accounting, banking, logistics, and contract systems; it does not replace them. Its first product milestone is one traceable buyer and supplier workflow, including a partial delivery and an explainable discrepancy.

## Repository status

This repository contains the engineering foundation. The API currently exposes operational health endpoints; business workflows, authentication, and public transaction APIs have not yet been implemented. The worker is an executable host for future durable processing and does not yet claim jobs.

## Quick start

Prerequisites: Go 1.26.8, Node.js 20 or newer with npm, Docker Compose v2, and Make.

```sh
cp .env.example .env
make db-up
make migrate-up
make dev
```

`make dev` starts the Go API, Go worker, and Next.js development server together in one terminal. The API listens on `:8080`; the web app listens on `:3000`. Compose starts PostgreSQL and local S3-compatible storage. It does not start application containers.

Install frontend dependencies once with `npm install` in `apps/web`. Runtime dependencies require registry access. See [local development](docs/development/local-setup.md) for details and service commands.

## Project map

- `apps/web/` — Next.js App Router application.
- `services/api/`, `services/worker/` — Go process entry points.
- `internal/` — configuration, database, migration, transport, and future domain/application packages.
- `migrations/` — ordered PostgreSQL SQL migrations.
- `docs/product/` — product requirements and scope.
- `docs/architecture/` — system, application, data, security, event, integration, and observability designs.
- `docs/development/` — contributor operating guides.
- `docs/decisions/` — architecture decision records.

## Common commands

Run `make help` for the complete command list. Main checks are `make check`, `make frontend-check`, and `make compose-config`.

## Product and engineering references

- [Product brief](docs/product/product-brief.md)
- [Core workflows](docs/product/core-workflows.md)
- [System architecture](docs/architecture/system-overview.md)
- [Domain model](docs/architecture/domain-model.md)
- [Contributing](CONTRIBUTING.md)
- [Security reporting](SECURITY.md)

## GitHub

The configured origin is `https://github.com/Raizeo/AccordRail.git`. Repository visibility and metadata require authenticated GitHub access and have not been verified from this environment. Suggested description and topics are in [repository operations](docs/development/repository-operations.md).
