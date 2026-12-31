## Summary

Describe the problem or need and summarize what changed.

Closes #

## Type of change

- [ ] `fix` — bug fix
- [ ] `feat` — new feature
- [ ] `docs` — documentation update
- [ ] `test` — adding or improving tests
- [ ] `chore` — tooling, CI, dependencies, or maintenance

## Scope and architectural checks

- [ ] Change stays focused on the linked issue without unrelated refactors
- [ ] No fabricated business behavior, mock metrics, or unsupported integration claims
- [ ] Organization isolation and resource authorization considered (if applicable)
- [ ] Historical facts preserved; no floating-point money; UTC timestamps (if applicable)
- [ ] Database migrations are ordered, paired (`.up.sql`/`.down.sql`), and forward-conscious (if applicable)
- [ ] Relevant product, architecture, or developer documentation updated

## Verification

List the exact commands executed and their results (do not claim checks passed unless you ran them):

- [ ] `make check`
- [ ] `make build`
- [ ] `make frontend-check`
- [ ] `make frontend-format-check`
- [ ] `make compose-config`

```text
Paste relevant command output or notes here.
```

## Security, configuration, and rollout notes

Call out any new environment variables, dependency changes, security impacts, or breaking changes.
