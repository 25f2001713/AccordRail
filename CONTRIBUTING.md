
# Contributing

Contributions should strengthen AccordRail's agreement-to-settlement traceability and preserve the boundaries in the [domain model](docs/architecture/domain-model.md). Start with a focused issue or explain the problem in the pull request. Avoid adding broad infrastructure or domain behaviour without a concrete product requirement.

## Development

Follow [local setup](docs/development/local-setup.md). Before a backend change, run `make check`; before a frontend change, run `make frontend-check`. Add focused tests for new behaviour, including organization boundaries, invalid transitions, retries, and partial failure when relevant. Do not claim checks passed unless they ran successfully.

## Changes

- Branch names: `feat/<short-name>`, `fix/<short-name>`, `docs/<short-name>`, `chore/<short-name>`.
- Commit messages use [Conventional Commits](https://www.conventionalcommits.org/), for example `feat(agreement): preserve amendment history`.
- Pull requests explain the business or engineering need, behaviour changed, verification run, and migration or security impact.
- Keep API contracts versioned and document externally visible behaviour.
- Never include real credentials, customer documents, or sensitive transaction data.

See [contribution workflow](docs/development/contribution-workflow.md) and [release process](docs/development/release-process.md).
