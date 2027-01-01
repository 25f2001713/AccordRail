# Testing strategy

Backend verification is `make check`: gofmt check, `go test ./...`, and `go vet ./...`. Use unit tests for domain rules and integration tests for PostgreSQL constraints and transaction behaviour. The platform foundation includes unit tests for configuration validation (`internal/platform/config`), operational HTTP handlers and request-ID filtering (`internal/platform/httpapi`), log-level setup (`internal/platform/logging`), and migration ordering/pairing (`migrations`). No commercial domain tests exist yet because no commercial behaviour has been implemented.

When adding commercial workflows, cover valid and invalid transitions, cross-organization authorization, duplicate requests/events, partial delivery and acceptance, transaction rollback, retry behaviour, and historical version preservation. Keep tests deterministic and avoid using production credentials or customer data.

Frontend verification is `make frontend-check`: ESLint, TypeScript, and production build. Compose validation is `make compose-config`; it parses `compose.yaml` without starting any service. Shell script linting is `make shellcheck`, which needs [ShellCheck](https://www.shellcheck.net/) installed locally.

CI has separate backend, frontend, Compose and shell script, Go vulnerability, and npm audit jobs. In addition to the backend checks and build, and the frontend lint, type, and build steps, it fails a pull request on Prettier formatting differences (`make frontend-format-check` locally), an invalid `compose.yaml`, or any ShellCheck finding in `scripts/dev.sh`.
