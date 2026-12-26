# ADR-0002: Go backend and Next.js frontend

- **Status:** Accepted
- **Date:** 2026-12-26
- **Decision owners:** AccordRail maintainers

## Context

The product requires an API-first backend with a separate web experience and a shared runtime for API and durable worker processes.

## Decision

Use Go for backend processes and Next.js with TypeScript and App Router in `apps/web/`. Keep business rules independent of HTTP and frontend code.

## Alternatives considered

No alternative stack was selected because the repository and product architecture already specify Go and Next.js.

## Consequences

Backend and frontend can use suitable tooling and release checks while sharing explicit API contracts. Contributors need Go and Node.js toolchains.

## Validation required

Validate framework and runtime upgrades through dependency updates and CI; the exact hosting model is not selected.
