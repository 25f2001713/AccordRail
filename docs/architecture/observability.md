# Observability strategy

The foundation uses structured JSON logs and API liveness/readiness endpoints. Readiness checks PostgreSQL connectivity; liveness only indicates that the process is serving. Health responses reveal no database details.

As business operations arrive, add metrics and traces for request latency, database health, outbox age, retry counts, processing outcomes, and integration handoff. Use correlation IDs across API, application, outbox, and adapters. Keep metric labels bounded and free of organization IDs or other sensitive/high-cardinality values.

Logs should carry operation and correlation context but never credentials, raw evidence, full event payloads, or unnecessary commercial data. OpenTelemetry, Prometheus, and Grafana remain planned until operational requirements warrant their deployment.
