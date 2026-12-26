# Repository operations

The configured origin is `https://github.com/Raizeo/AccordRail.git`. At bootstrap, GitHub CLI reported an invalid `Raizeo` token and could not reach the API because network access was blocked. Repository existence, visibility, description, topics, branch protection, and security settings therefore remain unverified. No remote settings were changed.

## Suggested metadata

- **Description:** API-first infrastructure for coordinating commercial agreements, execution, evidence, reconciliation, and settlement handoff.
- **Topics:** `commercial-transactions`, `transaction-workflows`, `modular-monolith`, `golang`, `nextjs`, `postgresql`, `b2b-integrations`.

## Conventions

- Branches: `feat/<short-name>`, `fix/<short-name>`, `docs/<short-name>`, `chore/<short-name>`.
- Commits: Conventional Commits (`feat(scope):`, `fix(scope):`, `docs:`, `chore:`).
- Releases: semantic version tags `vMAJOR.MINOR.PATCH`; see [release process](release-process.md).
- Suggested labels are in `.github/labels-proposal.md`; the file is not applied remotely.

Repository permissions, required checks, branch protection, secrets, vulnerability reporting, and label creation require an authorized maintainer and were not changed.
