"use client";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  PlayCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Badge, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { formatDateTimeUTC, formatMoney } from "@/lib/format";
import { useDemoStore } from "@/lib/store";
import type { LifecycleStageKey, StageState } from "@/lib/types";

function StageIcon({ state }: { state: StageState }) {
  if (state === "completed")
    return <CheckCircle2 size={14} color="var(--ok-text)" />;
  if (state === "active")
    return <PlayCircle size={14} color="var(--accent-ink)" />;
  if (state === "blocked")
    return <AlertCircle size={14} color="var(--err-text)" />;
  return <Clock size={14} color="var(--text-muted)" />;
}

export default function TransactionDetailPage() {
  const params = useParams<{ id: string }>();
  const { data, getAgreementById, getCounterpartyName } = useDemoStore();
  const txn = data.transactions.find((t) => t.id === params.id);
  const [selectedStage, setSelectedStage] = useState<LifecycleStageKey>(
    txn?.currentStage ?? "agreement",
  );

  if (!txn) {
    return (
      <EmptyState
        title="Transaction not found"
        description="This transaction does not exist in the current demo workspace."
        action={
          <Link href="/console/transactions" className="btn btn-sm">
            Back to transactions
          </Link>
        }
      />
    );
  }

  const agreement = getAgreementById(txn.agreementId);
  const obligations = data.obligations.filter(
    (o) => o.transactionId === txn.id,
  );
  const events = data.events.filter((e) => e.transactionId === txn.id);
  const evidence = data.evidence.filter((e) => e.transactionId === txn.id);
  const recCases = data.reconciliationCases.filter(
    (r) => r.transactionId === txn.id,
  );
  const settlements = data.settlements.filter(
    (s) => s.transactionId === txn.id,
  );
  const activeStageObj =
    txn.stages.find((s) => s.key === selectedStage) ?? txn.stages[0];

  const hasDeliveredMismatch = txn.deliveredQty !== txn.contractedQty;
  const hasAcceptedMismatch =
    txn.acceptedQty !== txn.deliveredQty && txn.acceptedQty > 0;
  const hasInvoicedMismatch =
    txn.invoicedQty !== txn.acceptedQty && txn.invoicedQty > 0;

  return (
    <>
      <PageHeader
        title={`${txn.reference} — ${txn.title}`}
        subtitle={`Pinned to ${agreement?.reference ?? txn.agreementId} v${txn.agreementVersion} between ${getCounterpartyName(txn.buyerOrgId)} and ${getCounterpartyName(txn.supplierOrgId)}.`}
        actions={
          <>
            <StatusBadge status={txn.status} />
            <Badge tone="neutral">
              {formatMoney(txn.value, { includeCode: true })}
            </Badge>
            <Link href="/console/transactions" className="btn btn-sm">
              <ArrowLeft size={13} /> Back
            </Link>
          </>
        }
      />

      {/* Signature Lifecycle Visualization */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Execution Lifecycle</h2>
            <p className="card-description">
              Select any stage to inspect linked obligations, events, evidence,
              reconciliation, or settlement state
            </p>
          </div>
          <Badge tone="accent">Stage: {txn.currentStage}</Badge>
        </div>
        <div
          className="card-body"
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          <div className="lifecycle-rail">
            {txn.stages.map((stage, idx) => (
              <button
                key={stage.key}
                type="button"
                className={`stage-node ${stage.state}${
                  selectedStage === stage.key ? " selected" : ""
                }`}
                onClick={() => setSelectedStage(stage.key)}
              >
                <div className="stage-node-head">
                  <span>0{idx + 1}</span>
                  <StageIcon state={stage.state} />
                </div>
                <div className="stage-node-label">{stage.label}</div>
                <div className="stage-node-summary">{stage.summary}</div>
              </button>
            ))}
          </div>

          <div
            style={{
              padding: "12px 14px",
              borderRadius: "var(--radius-md)",
              background: "var(--surface-sunken)",
              border: "1px solid var(--border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <strong style={{ fontSize: 13 }}>
                {activeStageObj.label} Stage
              </strong>{" "}
              <StatusBadge status={activeStageObj.state} />
              <div
                style={{
                  fontSize: 12.5,
                  color: "var(--text-secondary)",
                  marginTop: 4,
                }}
              >
                {activeStageObj.summary}
              </div>
            </div>
            {activeStageObj.updatedAt && (
              <span
                className="mono"
                style={{ fontSize: 11.5, color: "var(--text-muted)" }}
              >
                Updated {formatDateTimeUTC(activeStageObj.updatedAt)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Quantity Reconciliation Strip */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Quantity Comparison</h2>
            <p className="card-description">
              Contracted vs delivered vs accepted vs invoiced ({txn.unit}) at{" "}
              <span className="mono">{formatMoney(txn.unitPrice)}</span> / unit
            </p>
          </div>
        </div>
        <div className="card-body">
          <div className="qty-strip">
            <div className="qty-box">
              <div className="kv-label">Contracted</div>
              <div className="metric-value mono">
                {txn.contractedQty.toLocaleString("en-US")}
              </div>
            </div>
            <div
              className={`qty-box${hasDeliveredMismatch ? " mismatch" : ""}`}
            >
              <div className="kv-label">Delivered</div>
              <div className="metric-value mono">
                {txn.deliveredQty.toLocaleString("en-US")}
              </div>
            </div>
            <div className={`qty-box${hasAcceptedMismatch ? " mismatch" : ""}`}>
              <div className="kv-label">Accepted</div>
              <div className="metric-value mono">
                {txn.acceptedQty.toLocaleString("en-US")}
              </div>
            </div>
            <div className={`qty-box${hasInvoicedMismatch ? " mismatch" : ""}`}>
              <div className="kv-label">Invoiced</div>
              <div className="metric-value mono">
                {txn.invoicedQty.toLocaleString("en-US")}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              Linked Obligations ({obligations.length})
            </h2>
            <Link href="/console/obligations" className="btn btn-sm">
              All
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Obligation</th>
                  <th>Status</th>
                  <th>Progress</th>
                </tr>
              </thead>
              <tbody>
                {obligations.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link
                        href={`/console/obligations/${o.id}`}
                        className="ref-link"
                      >
                        {o.reference}
                      </Link>
                      <div className="cell-sub">{o.title}</div>
                    </td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="mono">{o.completionPercent}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Linked Evidence ({evidence.length})</h2>
            <Link href="/console/evidence" className="btn btn-sm">
              Open Evidence
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Document</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {evidence.map((ev) => (
                  <tr key={ev.id}>
                    <td className="mono">{ev.reference}</td>
                    <td>
                      <div className="cell-primary">{ev.title}</div>
                      <div className="cell-sub mono">{ev.fileName}</div>
                    </td>
                    <td>
                      <StatusBadge status={ev.verificationStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Reconciliation & Settlement</h2>
          </div>
          <div
            className="card-body"
            style={{ display: "flex", flexDirection: "column", gap: 10 }}
          >
            {recCases.map((rc) => (
              <Link
                key={rc.id}
                href="/console/reconciliation"
                style={{
                  padding: 12,
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border)",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <div>
                  <div className="ref-link">{rc.runReference}</div>
                  <div className="cell-sub">{rc.explanation}</div>
                </div>
                <StatusBadge status={rc.status} />
              </Link>
            ))}
            {settlements.map((s) => (
              <Link
                key={s.id}
                href="/console/settlement"
                style={{
                  padding: 12,
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border)",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <div>
                  <div className="ref-link">{s.reference}</div>
                  <div className="cell-sub mono">
                    Expected {formatMoney(s.expectedAmount)} · Confirmed{" "}
                    {formatMoney(s.confirmedAmount)}
                  </div>
                </div>
                <StatusBadge status={s.status} />
              </Link>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              Execution Event Timeline ({events.length})
            </h2>
            <Link href="/console/events" className="btn btn-sm">
              Inspect payloads
            </Link>
          </div>
          <div className="card-body">
            {events.length === 0 ? (
              <p
                style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}
              >
                No events recorded yet.
              </p>
            ) : (
              <div className="timeline">
                {events.map((evt) => (
                  <div className="timeline-item" key={evt.id}>
                    <span
                      className={`timeline-dot${
                        evt.processingStatus === "failed"
                          ? " err"
                          : evt.processingStatus === "retrying"
                            ? " warn"
                            : ""
                      }`}
                    />
                    <div>
                      <div style={{ fontSize: 13 }}>
                        <span className="mono">{evt.eventType}</span>{" "}
                        <StatusBadge
                          status={evt.processingStatus}
                          dot={false}
                        />
                      </div>
                      <div className="cell-sub">
                        {evt.sourceSystem} · {evt.externalRef}
                      </div>
                      <div
                        className="mono"
                        style={{
                          fontSize: 11,
                          color: "var(--text-muted)",
                          marginTop: 2,
                        }}
                      >
                        {formatDateTimeUTC(evt.occurredAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
