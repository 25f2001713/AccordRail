# Engineering instructions

## Project

AccordRail coordinates commercial agreements with execution, evidence, reconciliation, exception resolution, and settlement handoff across organizations. It complements existing business systems. The product brief and domain model in `docs/product/` and `docs/architecture/` are the primary specifications.

## Architecture

- Keep a modular monolith: one Go module, API and worker executables, PostgreSQL, and a Next.js frontend.
- Put business behaviour in `internal/`; keep `services/` entry points small.
- Keep domain rules independent of HTTP and persistence. Use explicit module contracts and avoid cycles.
- Introduce infrastructure only for a documented requirement. No Kubernetes, broker, or workflow engine without a decision record.
- Do not invent domain behaviour or fake production integrations to make a screen look complete.

## Correctness and security

- Preserve agreement versions and historical commercial facts. Conflicts must remain visible.
- Use PostgreSQL transactions and constraints for atomic invariants. Make retries and duplicate delivery safe.
- Organization isolation is mandatory. Verify membership and resource authorization; never trust a client-supplied organization ID.
- Validate external input, use safe public errors, and do not log secrets, tokens, document contents, or unnecessary commercial data.
- Never use floating-point arithmetic for money. Store instants in UTC.
- Treat uploaded content and external events as untrusted.

## Go

- Use the module declared in `go.mod`; pass `context.Context` through I/O; handle errors explicitly.
- Run `gofmt -w .`, `go test ./...`, and `go vet ./...` for backend changes.
- Keep constructors and dependencies explicit. Avoid abstractions that do not serve a real boundary.

## Frontend

- Keep the app in `apps/web/`, use App Router and TypeScript, and keep formatting consistent with the configured formatter.
- Keep presentation honest: no fabricated transactions, metrics, or capabilities.
- Verify with `npm run lint`, `npm run typecheck`, and `npm run build` from `apps/web/` when dependencies are available.

## Database and docs

- All schema changes use ordered, forward-conscious migrations under `migrations/`.
- Keep product decisions in `docs/product/`, architecture and ADRs in `docs/architecture/` and `docs/decisions/`, and contributor guides in `docs/development/`.
- Distinguish accepted decisions from proposals that still need validation.

## Git

- Use short-lived branches and Conventional Commits. Do not commit or push unless the user explicitly asks.
- Do not add secrets, generated dependency directories, or local environment files.
