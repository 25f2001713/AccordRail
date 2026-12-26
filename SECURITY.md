
# Security policy

AccordRail handles sensitive commercial records. Do not report vulnerabilities in public issues. Contact the repository maintainers through GitHub's private vulnerability reporting facility when available. If that facility is unavailable, contact the maintainers privately through an established channel and include a way to follow up. Do not attach production credentials or customer documents.

The repository's GitHub security settings and reporting contact have not been verified. Maintainers should enable private vulnerability reporting and publish a monitored contact before production use.

Reports should include affected revision or component, impact, reproduction steps, and any suggested mitigation. Please allow maintainers time to investigate and coordinate a fix before public disclosure.

## Baseline expectations

- Keep secrets in a managed secret store or protected environment configuration; `.env` is local-only.
- Enforce organization membership and resource-level authorization on every scoped operation.
- Validate API payloads and external events; return safe errors without internal details.
- Restrict evidence access after authorization checks; do not expose raw storage credentials or permanent public object URLs.
- Keep logs free of credentials, document contents, and unnecessary commercial details.
- Review dependency and container updates through automated checks and pull requests.
