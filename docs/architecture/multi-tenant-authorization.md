# Multi-tenant authorization

Organization isolation is a core correctness property. A user may have memberships in multiple organizations; every use case must evaluate the active membership and the resource's explicit sharing rules. A counterparty relationship alone does not grant access to every resource owned by either party.

For each organization-scoped operation:

1. Authenticate the actor.
2. Resolve the requested organization context.
3. Verify active membership and role/permission for the operation.
4. Load the resource through an organization-scoped query.
5. Verify explicit participation or sharing for cross-organization resources.
6. Record important decisions and actions with actor and organization context.

Tests must include cross-organization access attempts, resource ID guessing, membership removal, and shared transaction permissions. Database Row-Level Security is a proposed additional control; application authorization remains required regardless.
