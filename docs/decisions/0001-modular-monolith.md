# ADR-0001: Modular monolith

- **Status:** Accepted
- **Date:** 2026-12-26
- **Decision owners:** AccordRail maintainers

## Context

AccordRail needs clear business boundaries while its commercial workflow and operating scale are still being established. Prematurely distributed services would add consistency, deployment, and observability costs.

## Decision

Use a modular monolith: Go API and worker entry points in one Go module, shared PostgreSQL, and explicit domain/application boundaries under `internal/`. Keep Next.js as a separate frontend application. Split deployables only when a concrete requirement justifies it.

## Alternatives considered

- Microservices: rejected for the initial stage because domain boundaries and operational needs are still being validated.
- One undifferentiated application package: rejected because ownership and dependency direction need to remain explicit.

## Consequences

The platform gets simple local operation and transactional coordination. Teams must protect module boundaries and avoid shared-database coupling becoming informal cross-module access.

## Validation required

Revisit when a domain needs independent scaling, release cadence, or ownership that outweighs distributed-system cost.
