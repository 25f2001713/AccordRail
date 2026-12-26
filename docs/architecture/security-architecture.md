# Security architecture

AccordRail coordinates records between organizations that do not automatically trust one another. Authentication proves an identity; membership and resource-level authorization determine what that identity may do in the selected organization and shared transaction.

## Baseline controls

- Deny access unless an explicit membership and resource-sharing rule allows it.
- Treat client organization IDs as context selectors only; resolve and verify access server-side.
- Validate types, lengths, state, and business constraints at boundaries. External events and uploaded files are untrusted.
- Return stable, safe errors and keep stack traces, SQL, secrets, and sensitive commercial content out of responses and logs.
- Keep credentials in deployment secret management. `.env.example` contains local-only values; never reuse them outside development.
- Authorize evidence access before issuing short-lived object access. Validate size and claimed content type, compute a content hash, and retain provenance.
- Use least-privilege database and storage credentials, TLS outside local development, dependency scanning, and reviewed container updates.
- Record important actions without copying unnecessary sensitive data into audit metadata.

Authentication provider, account lifecycle, roles, exact sharing policy, encryption/key management, retention, and regulatory obligations require product and security validation before production.
