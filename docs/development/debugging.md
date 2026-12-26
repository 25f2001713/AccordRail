# Debugging

- Check `GET /healthz` for process liveness and `GET /readyz` for PostgreSQL readiness.
- API and worker emit JSON logs to stdout. Their startup errors include safe operational context; database URLs and credentials must not be printed.
- Inspect local infrastructure with `docker compose ps` and `docker compose logs postgres minio`.
- Check application configuration in the process environment. `.env` is not automatically loaded.
- Use `docker compose config -q` to diagnose Compose configuration before starting containers.
- For database changes, inspect `accordrail_schema_migrations` and the exact ordered files. Never repair production state by manually editing schema.

Do not paste tokens, passwords, evidence documents, or sensitive transaction payloads into issues or logs.
