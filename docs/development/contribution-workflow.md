# Contribution workflow

1. Review the product brief, domain model, and relevant ADRs before changing business behaviour.
2. Create a short-lived `feat/`, `fix/`, `docs/`, or `chore/` branch.
3. Keep the change focused and add domain, persistence, or UI tests appropriate to the behaviour.
4. Run `make check`; for web changes also run `make frontend-check`; validate Compose changes with `make compose-config`.
5. Update API/product/architecture documentation and migration notes when externally visible behaviour or invariants change.
6. Open a pull request with the repository template. Use Conventional Commits.

Do not include secrets or real commercial documents. Maintainers should review security boundaries and organization isolation on any data access path.
