# Application architecture

## Runtime processes

The application is one Go module with separate API and worker processes. The Next.js app is a distinct presentation application. API and worker share configuration, database, migration, logging, and future domain/application packages.

```text
Browser → Next.js → versioned Go REST API → application services → domain modules
                                              │                    │
                                              └──── ports/adapters ─┴→ PostgreSQL / S3
Worker → application services → domain modules → PostgreSQL outbox and adapters
```

The current API only provides `/healthz` and `/readyz`. The worker currently opens and verifies the database pool, waits for termination, and claims no jobs. This is an honest process foundation, not a completed product API or event processor.

## Dependency direction

- Transport parses and validates requests and translates application results to versioned HTTP contracts.
- Application services coordinate use cases and transaction boundaries.
- Domain packages own business invariants and state transitions.
- Infrastructure adapters implement storage, object storage, and external integration ports.
- Domain and application packages do not import transport or infrastructure implementations.

Create packages when an operation needs them; the conceptual tree in the system overview is not a demand to create empty directories. Keep module ownership explicit and avoid cycles.

## Configuration and lifecycle

Configuration comes from environment variables and is validated before startup. API and worker fail fast if their required PostgreSQL URL is absent or invalid. Each process owns and closes its pool. The API has request timeouts, health/readiness checks, and signal-driven graceful shutdown. Local Compose starts infrastructure only.

## API conventions

Public routes will be versioned under `/api/v1`. Request and response types belong to transport contracts, not database records. Errors must have stable public codes and safe messages; internal diagnostics stay in structured logs. Idempotency keys should be explicit for operations that can cause duplicate effects.
