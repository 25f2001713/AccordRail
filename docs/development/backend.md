# Backend development

The API, worker, and migration tool are Go executables in `services/` and share `go.mod`. Keep `main` functions focused on configuration, dependency setup, lifecycle, and error reporting. Cross-cutting runtime code lives in `internal/platform/`; business domains and application use cases will live under `internal/` as they are designed.

Pass contexts to I/O, wrap errors with operation context, use structured logs, and close resources. Keep HTTP types and persistence models out of domain APIs. Use database transactions for atomic commercial operations and preserve history rather than overwriting facts.

Run `make check` and `make build` for backend changes. Add tests around state transitions, tenant boundaries, idempotency, concurrency, and partial failure as those behaviours are implemented. The worker must not claim a task until durable ownership, retry, and failure semantics exist.
