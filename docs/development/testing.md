# Testing strategy

Backend verification is `make check`: gofmt check, `go test ./...`, and `go vet ./...`. Use unit tests for domain rules and integration tests for PostgreSQL constraints and transaction behaviour. The current platform foundation has configuration tests; no commercial domain tests exist because no commercial behaviour has been implemented.

When adding commercial workflows, cover valid and invalid transitions, cross-organization authorization, duplicate requests/events, partial delivery and acceptance, transaction rollback, retry behaviour, and historical version preservation. Keep tests deterministic and avoid using production credentials or customer data.

Frontend verification is `make frontend-check`: ESLint, TypeScript, and production build. Compose validation is `make compose-config`. CI has separate backend, frontend, Go vulnerability, and npm audit jobs.
