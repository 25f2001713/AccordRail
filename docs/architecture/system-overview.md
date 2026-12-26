# AccordRail — System Architecture

**Status:** Initial architecture  
**Architecture style:** Modular monolith  
**Primary backend language:** Go  
**Frontend:** Next.js + TypeScript  
**Primary database:** PostgreSQL

---

## 1. Architecture Goals

AccordRail must coordinate commercial transactions across independent organizations and their existing software systems.

The architecture must support:

- Strict organization-level data isolation.
- Versioned commercial agreements.
- Reliable transaction state transitions.
- Durable obligation and workflow execution.
- Evidence collection and traceability.
- Deterministic financial reconciliation.
- Discrepancy and dispute resolution.
- Safe settlement handoff.
- External system integrations.
- Auditable business operations.

Correctness, reliability, and traceability take priority over premature infrastructure complexity.

## 2. High-Level Architecture

The initial system consists of three application components:

1. Web application.
2. Backend API.
3. Background worker.

They share one Go backend module and one PostgreSQL database, with clear domain boundaries.

```text
                    ┌─────────────────────────┐
                    │       Web Client        │
                    │    Next.js / TypeScript │
                    └────────────┬────────────┘
                                 │
                              HTTPS
                                 │
                    ┌────────────▼────────────┐
                    │       Go API            │
                    │                         │
                    │ Authentication          │
                    │ Authorization           │
                    │ Request Validation      │
                    │ Application Services    │
                    └────────────┬────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │      Domain Modules     │
                    │                         │
                    │ Organization            │
                    │ Identity                │
                    │ Agreement               │
                    │ Transaction             │
                    │ Obligation              │
                    │ Workflow                │
                    │ Evidence                │
                    │ Reconciliation          │
                    │ Dispute                 │
                    │ Settlement              │
                    │ Audit                   │
                    └────────────┬────────────┘
                                 │
              ┌──────────────────┼──────────────────┐
              │                  │                  │
       ┌──────▼──────┐    ┌──────▼──────┐    ┌──────▼──────┐
       │ PostgreSQL  │    │ Object      │    │ Outbox /    │
       │             │    │ Storage     │    │ Event Queue │
       │ Domain Data │    │ Documents   │    │             │
       │ Audit Data  │    │ Evidence    │    │             │
       └─────────────┘    └─────────────┘    └──────┬──────┘
                                                   │
                                         ┌─────────▼─────────┐
                                         │  Background Worker │
                                         │                    │
                                         │ Workflow Execution │
                                         │ Event Processing   │
                                         │ Reconciliation     │
                                         │ Integration Jobs   │
                                         └─────────┬──────────┘
                                                   │
                                         ┌─────────▼─────────┐
                                         │ External Systems   │
                                         │                    │
                                         │ ERP / Accounting   │
                                         │ Logistics          │
                                         │ Payment Providers  │
                                         └────────────────────┘
```

The diagram represents logical responsibilities, not separate deployable microservices.

## 3. Repository and Runtime Structure

### `apps/web/`

Next.js frontend.

Responsibilities:

- Organization workspace.
- User authentication interface.
- Agreement management.
- Transaction overview.
- Obligation and milestone tracking.
- Evidence submission and review.
- Reconciliation results.
- Dispute resolution.
- Settlement approvals.

The frontend communicates with the backend through versioned APIs.

It must not directly access internal database tables.

### `services/api/`

Go API entry point.

Responsibilities:

- HTTP server initialization.
- Route registration.
- Middleware configuration.
- Authentication and authorization integration.
- Dependency initialization.
- Graceful shutdown.
- Health and readiness endpoints.

Keep the executable entry point small.

Business logic must not accumulate inside HTTP handlers.

### `services/worker/`

Go background worker entry point. The current executable initializes configuration and PostgreSQL, waits for shutdown, and does not yet claim work.

Planned responsibilities:

- Processing durable jobs.
- Dispatching workflow activities.
- Processing outbox events.
- Handling external integration events.
- Executing reconciliation tasks.
- Retrying recoverable failures.
- Reporting processing failures.

The worker must be safe under process restarts and duplicate job delivery.

### `internal/`

Contains the platform's business domains and application logic.

Each module should expose a small, intentional interface to other modules.

### `migrations/`

Contains version-controlled PostgreSQL schema migrations.

### `packages/contracts/`

Planned location for shared API contracts and schemas once more than one consumer needs generated or shared contract artifacts. No package exists yet.

Contracts should describe externally visible request, response, and event formats without exposing internal persistence models.

### `infra/`

Reserved for infrastructure configuration when deployment or observability definitions are introduced. Local infrastructure currently lives in `compose.yaml`.

## 4. Domain Architecture

The platform is divided into business domains rather than technical layers alone.

### Organization

Owns:

- Organization records.
- Organization membership relationships.
- Counterparty relationships.
- Organization status.

### Identity

Owns:

- User identity.
- Authentication integration.
- Sessions or tokens.
- Role and permission definitions.

Authorization decisions must consider both the user and the organization context.

### Agreement

Owns:

- Commercial agreements.
- Agreement versions.
- Structured commercial terms.
- Amendments.
- Effective dates.
- Agreement status.

Agreement versions must be preserved.

### Transaction

Owns:

- Commercial transaction records.
- Agreement association.
- Transaction participants.
- Transaction lifecycle.
- Transaction-level history.

A transaction must retain the agreement version applicable to its creation or explicitly recorded amendment.

### Obligation

Owns:

- Responsibilities.
- Deliverables.
- Expected quantities.
- Deadlines.
- Dependencies.
- Completion state.

### Workflow

Owns:

- Workflow definitions.
- Execution state.
- Durable job coordination.
- Retry and recovery policies.
- Workflow progression.

The workflow module coordinates domain operations but should not become the owner of every business rule.

### Evidence

Owns:

- Evidence metadata.
- Document references.
- Evidence classification.
- Submission and review status.
- Associations with obligations and transactions.

Binary document storage belongs in object storage rather than PostgreSQL.

### Reconciliation

Owns:

- Reconciliation rules.
- Reconciliation runs.
- Expected versus actual comparisons.
- Financial and quantity discrepancies.
- Reconciliation results.

Financial calculations must use decimal-safe representations.

### Dispute

Owns:

- Discrepancy resolution workflows.
- Dispute assignments.
- Supporting evidence.
- Resolution decisions.
- Resolution history.

### Settlement

Owns:

- Settlement calculations based on approved records.
- Settlement instructions.
- Approval state.
- External settlement handoff.
- Settlement history.

This module must not silently initiate irreversible financial actions.

### Audit

Owns:

- Important business action records.
- Actor identity.
- Organization context.
- Resource references.
- Event timestamps.
- Relevant change metadata.

Audit records should be append-only from the application's perspective.

## 5. Dependency Rules

Use a clear dependency direction.

```text
Transport / HTTP
       │
       ▼
Application Services
       │
       ▼
Domain Modules
       │
       ▼
Interfaces / Ports
       │
       ▼
Infrastructure Adapters
```

Important rules:

1. Domain logic must not depend on HTTP handlers.
2. Domain modules must not depend on frontend implementation.
3. Persistence concerns must not leak into business rules.
4. External integrations must be accessed through explicit interfaces.
5. Avoid circular dependencies between domain modules.
6. Avoid a universal shared package that contains unrelated business logic.
7. Cross-module operations should use explicit application-level contracts.

A module may depend on another module's public contract, but should not reach into its private implementation.

## 6. Application and Domain Separation

Each domain should separate business behaviour from transport and infrastructure.

A typical module may eventually contain:

```text
internal/agreement/
├── domain/
│   ├── agreement.go
│   ├── version.go
│   └── terms.go
├── application/
│   ├── create_agreement.go
│   ├── amend_agreement.go
│   └── get_agreement.go
├── ports/
│   └── repository.go
└── infrastructure/
    └── postgres/
        └── repository.go
```

This is a conceptual example, not a requirement to create every folder immediately.

Avoid excessive file splitting when a module is still small.

## 7. Transaction Runtime

The transaction runtime is central to AccordRail.

It must coordinate the commercial lifecycle without losing important state or history.

Responsibilities:

- Transaction creation.
- State transitions.
- Obligation association.
- Event recording.
- Agreement version association.
- Transaction history.
- Concurrent update handling.
- Cancellation and amendment handling.

State changes must be validated against explicit transition rules.

For example, a transaction must not be marked settled merely because an invoice was submitted.

Important state transitions should be recorded with:

- Previous state.
- New state.
- Actor.
- Organization context.
- Timestamp.
- Reason or supporting reference.

Where database state and an emitted event must remain consistent, use a transactional outbox.

## 8. Event Processing and Reliability

AccordRail will receive events from internal operations and external systems.

Examples:

- Agreement approved.
- Transaction created.
- Obligation completed.
- Shipment recorded.
- Goods received.
- Inspection accepted.
- Invoice submitted.
- Reconciliation completed.
- Dispute resolved.
- Settlement approved.

### Initial event strategy

Start with PostgreSQL-backed event and job records.

Use the transactional outbox pattern:

1. Begin a database transaction.
2. Update the business record.
3. Insert the corresponding outbox event.
4. Commit both changes together.
5. Worker claims pending events.
6. Worker processes the event.
7. Successful processing is recorded.

This prevents business state from committing while its corresponding event is silently lost.

### Reliability requirements

- Idempotent consumers.
- Duplicate event detection.
- Bounded retries.
- Backoff for recoverable failures.
- Explicit failed-event handling.
- Processing visibility.
- Safe worker restarts.

A future message broker can be introduced when throughput or integration requirements justify it.

## 9. Database Architecture

PostgreSQL is the primary transactional database.

It stores:

- Organizations.
- Users and memberships.
- Agreements and versions.
- Commercial transactions.
- Obligations and milestones.
- Evidence metadata.
- Invoices.
- Reconciliation records.
- Disputes.
- Settlement instructions.
- Audit events.
- Outbox and job records.

### Data integrity

- Use foreign keys where appropriate.
- Enforce important invariants at the database level.
- Use transactions for multi-record state changes.
- Use explicit uniqueness constraints for idempotency.
- Use optimistic concurrency or locking where appropriate.
- Store financial values using exact decimal or integer minor-unit representations with explicit currency semantics.
- Store timestamps in UTC.

### Multi-tenancy

Organization ownership must be explicit in the data model.

Every organization-scoped query must enforce the caller's authorization context.

Database-level protections such as PostgreSQL Row-Level Security may be evaluated as an additional defence.

Application authorization remains mandatory.

## 10. Evidence and Object Storage

Documents and binary evidence should be stored outside the relational database.

Use an S3-compatible storage interface.

Responsibilities include:

- Upload handling.
- Metadata persistence.
- Secure access.
- Content type validation.
- File size limits.
- Document references.
- Retention and lifecycle policies.

Store object references and metadata in PostgreSQL.

Do not treat an object-storage URL as authorization.

Access must be checked against the associated organization and resource before issuing download access.

## 11. API Architecture

The initial API uses REST over HTTPS.

Organize endpoints around business resources and explicit operations.

Example resource groups:

```text
/api/v1/organizations
/api/v1/agreements
/api/v1/transactions
/api/v1/obligations
/api/v1/evidence
/api/v1/invoices
/api/v1/reconciliation-runs
/api/v1/disputes
/api/v1/settlement-instructions
```

Use explicit request and response contracts.

Requirements:

- Consistent error format.
- Request validation.
- Pagination.
- Filtering.
- Authentication.
- Organization-aware authorization.
- Idempotency for suitable write operations.
- API versioning.

Do not expose database models directly.

## 12. External Integration Architecture

External systems should be integrated through adapters.

Potential integrations include:

- ERP platforms.
- Accounting software.
- Logistics providers.
- Warehouse management systems.
- Payment providers.
- Identity providers.

Keep vendor-specific data mapping and authentication outside core domain logic.

External system failures must not corrupt the internal transaction state.

Integration operations should be traceable and retry-safe.

## 13. Security Architecture

Security is a cross-cutting system requirement.

### Authentication

Verify the identity of every authenticated user or integration client.

### Authorization

Check permissions at the resource and organization level.

### Tenant isolation

A user belonging to one organization must not gain access to another organization's private records without an explicitly authorized relationship and permission.

### Integration security

- Verify webhook signatures where supported.
- Validate external payloads.
- Protect credentials.
- Apply request limits.
- Record integration failures without exposing secrets.

### Auditability

Important commercial actions must be attributable to an actor and organization.

## 14. Observability

Use OpenTelemetry as the instrumentation foundation.

Potential components:

- OpenTelemetry SDK.
- Prometheus metrics.
- Grafana dashboards.
- Structured application logs.

Track:

- API request latency.
- API error rates.
- Worker processing latency.
- Failed job counts.
- Outbox backlog.
- Reconciliation failures.
- External integration failures.
- Database health.

Use correlation identifiers to connect API requests, background jobs, and business events.

Never include credentials or sensitive commercial document contents in telemetry.

## 15. Initial Deployment Architecture

Local development should use Docker Compose.

Initial infrastructure:

- PostgreSQL.
- S3-compatible object storage.
- API.
- Worker.
- Web application.

The Go API and worker may run as separate processes while sharing the same codebase and database.

Production deployment topology should be selected based on operational requirements rather than assuming Kubernetes is necessary.

## 16. Architectural Evolution

The architecture should evolve through demonstrated requirements.

Possible future changes:

- Dedicated workflow orchestration infrastructure.
- Message broker for higher-volume event distribution.
- Separate services for independently scaling domains.
- Dedicated integration runtime.
- Read models for high-volume transaction queries.
- Regional deployment and data residency support.

These are possible evolution paths, not initial implementation requirements.

Do not introduce distributed infrastructure simply to make the architecture appear sophisticated.

## 17. Architectural Invariants

The following principles must remain true as AccordRail evolves:

1. Commercial transaction history must be traceable.
2. Agreement versions must remain historically meaningful.
3. Organization boundaries must be enforced.
4. Important state transitions must be explicit.
5. Reconciliation must be deterministic and explainable.
6. Duplicate requests must not create unintended duplicate effects.
7. External failures must not silently corrupt internal state.
8. Settlement must require the appropriate approval.
9. Evidence must have provenance and access controls.
10. Every important business action must be auditable.

---

## 18. Initial Implementation Sequence

Implement the architecture incrementally.

### Phase 1 — Foundation

- Go module and application entry points.
- Configuration management.
- PostgreSQL connectivity.
- Database migration tooling.
- Structured logging.
- Health and readiness endpoints.

### Phase 2 — Organization and Identity

- Organization records.
- User membership.
- Authentication.
- Organization-scoped authorization.
- Counterparty relationships.

### Phase 3 — Agreements and Transactions

- Agreement creation.
- Agreement versioning.
- Structured terms.
- Transaction creation.
- Transaction state management.

### Phase 4 — Obligations and Workflow

- Obligation generation.
- Milestone tracking.
- Workflow state.
- Durable background processing.

### Phase 5 — Evidence and Reconciliation

- Evidence metadata.
- Object storage.
- Delivery and acceptance records.
- Invoice records.
- Deterministic reconciliation.

### Phase 6 — Disputes and Settlement

- Discrepancy resolution.
- Approval workflows.
- Settlement instruction generation.
- External handoff interface.

### Phase 7 — Web Application and Integration

- Organization workspace.
- Transaction views.
- Evidence and reconciliation interfaces.
- Integration endpoints.
- Deployment and operational hardening.

The implementation sequence may be adjusted as domain dependencies become clearer, but each phase must preserve the architectural invariants.
