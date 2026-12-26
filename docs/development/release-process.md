# Release process

Releases are not yet automated. Use semantic version tags `vMAJOR.MINOR.PATCH` after the API compatibility and deployment process are established. Before a release, require green backend/frontend/security CI, review migration compatibility and rollback, verify configuration changes, and prepare release notes that identify API, data, and operational changes.

Do not publish a release or apply production migrations from a developer workstation. Production deployment environments, approval policy, artifact signing, and rollback procedures remain to be designed.
