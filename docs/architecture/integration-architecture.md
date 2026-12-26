# Integration architecture

AccordRail coordinates existing ERP, accounting, logistics, contract, and financial systems through versioned APIs and isolated adapters. The core domain must not depend on any vendor SDK or provider-specific identifiers.

## Boundaries

- Inbound REST and webhook adapters validate signatures, source identity, payload shape, and idempotency references before application use.
- Outbound adapters map approved domain outcomes to explicit provider contracts and persist attempt/result references.
- Adapter retries do not imply that an external side effect is safe. Use provider idempotency where offered and represent unknown outcomes for reconciliation.
- Store credentials outside source control and minimize data sent to providers.
- Version external contracts independently from internal persistence models.

The initial implementation should choose one concrete workflow integration only after the core model and customer system are understood. No provider or integration has been selected.
