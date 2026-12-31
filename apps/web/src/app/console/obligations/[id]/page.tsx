"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Badge,
  EmptyState,
  PageHeader,
  ProgressBar,
  StatusBadge,
} from "@/components/ui";
import { formatDateTimeUTC, formatDateUTC } from "@/lib/format";
import { useDemoStore } from "@/lib/store";
import type { ObligationStatus } from "@/lib/types";

export default function ObligationDetailPage() {
  const params = useParams<{ id: string }>();
  const {
    data,
    getAgreementById,
    getCounterpartyName,
    updateObligationStatus,
  } = useDemoStore();

  const obligation = data.obligations.find((o) => o.id === params.id);
  if (!obligation) {
    return (
      <EmptyState
        title="Obligation not found"
        description="The requested obligation could not be found in demo state."
        action={
          <Link href="/console/obligations" className="btn btn-sm">
            Back to obligations
          </Link>
        }
      />
    );
  }

  const agreement = getAgreementById(obligation.agreementId);
  const transaction = data.transactions.find(
    (t) => t.id === obligation.transactionId,
  );
  const evidence = data.evidence.filter(
    (e) =>
      e.obligationId === obligation.id || obligation.evidenceIds.includes(e.id),
  );
  const events = data.events.filter((e) => e.obligationId === obligation.id);

  const handleTransition = (status: ObligationStatus, pct: number) => {
    updateObligationStatus(obligation.id, status, pct);
  };

  return (
    <>
      <PageHeader
        title={`${obligation.reference} — ${obligation.title}`}
        subtitle={obligation.description}
        actions={
          <>
            <StatusBadge status={obligation.status} />
            <StatusBadge status={obligation.priority} dot={false} />
            <Link href="/console/obligations" className="btn btn-sm">
              <ArrowLeft size={13} /> Back
            </Link>
          </>
        }
      />

      <div className="grid-asymmetric">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Obligation Details</h2>
            <Badge tone="neutral">Demo State</Badge>
          </div>
          <div
            className="card-body"
            style={{ display: "flex", flexDirection: "column", gap: 18 }}
          >
            <div className="kv-grid">
              <div>
                <div className="kv-label">Responsible Organization</div>
                <div className="kv-value">
                  {getCounterpartyName(obligation.responsibleOrgId)}
                </div>
              </div>
              <div>
                <div className="kv-label">Due Date</div>
                <div className="kv-value mono">
                  {formatDateUTC(obligation.dueDate)}
                </div>
              </div>
              <div>
                <div className="kv-label">Agreement</div>
                <div className="kv-value">
                  {agreement ? (
                    <Link
                      href={`/console/agreements/${agreement.id}`}
                      className="ref-link"
                    >
                      {agreement.reference}
                    </Link>
                  ) : (
                    obligation.agreementId
                  )}
                </div>
              </div>
              <div>
                <div className="kv-label">Transaction</div>
                <div className="kv-value">
                  {transaction ? (
                    <Link
                      href={`/console/transactions/${transaction.id}`}
                      className="ref-link"
                    >
                      {transaction.reference}
                    </Link>
                  ) : (
                    obligation.transactionId
                  )}
                </div>
              </div>
              {typeof obligation.expectedQuantity === "number" && (
                <div>
                  <div className="kv-label">Expected vs Actual Quantity</div>
                  <div className="kv-value mono">
                    {(obligation.actualQuantity ?? 0).toLocaleString("en-US")} /{" "}
                    {obligation.expectedQuantity.toLocaleString("en-US")}{" "}
                    {obligation.unit}
                  </div>
                </div>
              )}
              <div>
                <div className="kv-label">Last Updated</div>
                <div className="kv-value mono">
                  {formatDateTimeUTC(obligation.updatedAt)}
                </div>
              </div>
            </div>

            <div>
              <div className="kv-label" style={{ marginBottom: 6 }}>
                Completion Progress
              </div>
              <ProgressBar
                percent={obligation.completionPercent}
                tone={
                  obligation.status === "disputed" ||
                  obligation.status === "overdue"
                    ? "err"
                    : "accent"
                }
              />
            </div>

            <div
              style={{
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
                paddingTop: 4,
              }}
            >
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => handleTransition("in_progress", 50)}
              >
                Mark In Progress (50%)
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => handleTransition("partially_completed", 80)}
              >
                Mark Partial (80%)
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => handleTransition("completed", 100)}
              >
                Mark Completed (100%)
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Execution History</h2>
          </div>
          <div className="card-body">
            {events.length === 0 ? (
              <p
                style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}
              >
                No execution events linked to this obligation yet.
              </p>
            ) : (
              <div className="timeline">
                {events.map((evt) => (
                  <div className="timeline-item" key={evt.id}>
                    <span className="timeline-dot" />
                    <div>
                      <div className="mono" style={{ fontSize: 12 }}>
                        {evt.eventType}
                      </div>
                      <div className="cell-sub">{evt.sourceSystem}</div>
                      <div
                        className="mono"
                        style={{
                          fontSize: 11,
                          color: "var(--text-muted)",
                          marginTop: 3,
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

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Linked Evidence ({evidence.length})</h2>
          <Link href="/console/evidence" className="btn btn-sm">
            Open Evidence Workspace
          </Link>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Title</th>
                <th>Type</th>
                <th>Status</th>
                <th>Uploaded</th>
              </tr>
            </thead>
            <tbody>
              {evidence.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    style={{ textAlign: "center", color: "var(--text-muted)" }}
                  >
                    No supporting evidence attached yet.
                  </td>
                </tr>
              ) : (
                evidence.map((ev) => (
                  <tr key={ev.id}>
                    <td className="mono">{ev.reference}</td>
                    <td>{ev.title}</td>
                    <td>{ev.type.replaceAll("_", " ")}</td>
                    <td>
                      <StatusBadge status={ev.verificationStatus} />
                    </td>
                    <td className="mono">{formatDateTimeUTC(ev.uploadedAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
