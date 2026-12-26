# Core product workflows

These workflows preserve the sequence in the product brief. They describe intended product behaviour, not currently implemented APIs.

## Agreement to transaction

1. An organization creates a versioned agreement and identifies its counterparty.
2. The parties review and accept the applicable version through an explicit process.
3. An authorized party starts a transaction referencing the exact agreement version.
4. Structured terms become obligations with responsible organizations, expected outcomes, due dates, and evidence requirements.

An amendment creates an explicit new version or amendment record. It does not silently rewrite terms already governing a transaction.

## Execution and evidence

1. Participating organizations record milestones and operational events with source, occurrence time, and receipt time.
2. An authorized participant submits evidence metadata and a document through controlled object storage.
3. Evidence review records a decision and actor. Rejected or superseded evidence remains traceable.
4. Partial completion is represented as partial completion, not as a completed obligation.

## Reconciliation and resolution

1. A reconciliation run records its rule-set version and identifiable input records.
2. Deterministic rules compare contractual and observed quantities, prices, and amounts using exact arithmetic.
3. Each mismatch is a discrepancy with expected and actual values and relevant units or currency.
4. Authorized parties can open and resolve disputes with evidence and attributable decisions.
5. A rerun creates a new result; it does not erase the history of a prior run or discrepancy.

## Settlement handoff

1. An authorized actor approves a settlement basis derived from approved records.
2. AccordRail creates an idempotent settlement instruction for an external financial or accounting system.
3. Handoff status and external payment confirmation are separate facts.

AccordRail does not custody funds or act as a bank or payment processor in the initial release.
