# ADR-0006: Multi-tenant authorization approach

- **Status:** Proposed
- **Date:** 2026-12-26
- **Decision owners:** AccordRail maintainers

## Context

Users may belong to multiple organizations, and a counterparty relationship alone must not expose all resources. Cross-organization access is a core trust boundary.

## Decision

Propose explicit application-level authorization on every organization-scoped operation: authenticate actor, verify active membership and permission, scope queries to organization ownership, and verify explicit participation/sharing for shared resources. Evaluate PostgreSQL RLS as defence in depth; it never replaces application authorization.

## Alternatives considered

- Trusting client-provided organization IDs: rejected because it permits cross-tenant access.
- RLS alone: rejected because business/resource permissions still require application context.

## Consequences

Authorization must be designed into application service interfaces and verified through cross-organization tests. Exact roles, sharing and support-access policy are not settled.

## Validation required

Product/security owners must choose identity provider, membership lifecycle, resource-sharing semantics, role model, support access, and whether RLS is required before domain endpoints are exposed.
