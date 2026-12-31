"use client";

import { RefreshCw, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Badge,
  CopyButton,
  Drawer,
  EmptyState,
  PageHeader,
  StatusBadge,
} from "@/components/ui";
import { formatDateTimeUTC } from "@/lib/format";
import { useDemoStore } from "@/lib/store";
import type { ExecutionEvent } from "@/lib/types";

export default function ExecutionEventsPage() {
  const { data, getCounterpartyName, retryExecutionEvent } = useDemoStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<ExecutionEvent | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.events.filter((e) => {
      if (statusFilter !== "all" && e.processingStatus !== statusFilter)
        return false;
      if (!q) return true;
      return `${e.id} ${e.eventType} ${e.sourceSystem} ${e.externalRef} ${e.transactionId}`
        .toLowerCase()
        .includes(q);
    });
  }, [data.events, query, statusFilter]);

  const activeEvent = selected
    ? (data.events.find((e) => e.id === selected.id) ?? selected)
    : null;

  return (
    <>
      <PageHeader
        title="Execution Events"
        subtitle="Inspect ingested operational events, retry attempts, and sanitized JSON payloads from connected systems."
      />

      <div className="notice-banner">
        <strong>Observability prototype:</strong> Event payloads shown here are
        sanitized fictional examples. Real transactional outbox ingestion is
        tracked on the backend roadmap (issue #22).
      </div>

      <div className="card">
        <div className="card-header">
          <div className="toolbar" style={{ width: "100%" }}>
            <div className="toolbar-group">
              <div className="input-with-icon">
                <Search size={14} />
                <input
                  type="search"
                  className="input"
                  placeholder="Search event ID, type, source..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <select
                className="select"
                aria-label="Filter by processing status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="processed">Processed</option>
                <option value="retrying">Retrying</option>
                <option value="failed">Failed</option>
                <option value="pending">Pending</option>
              </select>
            </div>
            <Badge tone="neutral">{filtered.length} events</Badge>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No events match your filters"
            description="Try clearing the search query or selecting another processing status."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Event ID</th>
                  <th>Event Type</th>
                  <th>Transaction</th>
                  <th>Source System</th>
                  <th>Organization</th>
                  <th>Status</th>
                  <th>Retries</th>
                  <th>Occurred (UTC)</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((evt) => {
                  const txn = data.transactions.find(
                    (t) => t.id === evt.transactionId,
                  );
                  return (
                    <tr
                      key={evt.id}
                      className="clickable"
                      onClick={() => setSelected(evt)}
                    >
                      <td
                        className="mono"
                        style={{ color: "var(--accent-ink)" }}
                      >
                        {evt.id}
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {evt.eventType}
                      </td>
                      <td>
                        {txn ? (
                          <Link
                            href={`/console/transactions/${txn.id}`}
                            className="ref-link"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {txn.reference}
                          </Link>
                        ) : (
                          evt.transactionId
                        )}
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {evt.sourceSystem}
                      </td>
                      <td>{getCounterpartyName(evt.sourceOrgId)}</td>
                      <td>
                        <StatusBadge status={evt.processingStatus} />
                      </td>
                      <td className="mono">
                        {evt.retryCount} / {evt.maxRetries}
                      </td>
                      <td
                        className="mono"
                        style={{ fontSize: 12, whiteSpace: "nowrap" }}
                      >
                        {formatDateTimeUTC(evt.occurredAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Drawer
        open={Boolean(activeEvent)}
        title={activeEvent ? activeEvent.eventType : ""}
        subtitle={
          activeEvent
            ? `${activeEvent.id} · ${activeEvent.sourceSystem} · ${activeEvent.externalRef}`
            : undefined
        }
        onClose={() => setSelected(null)}
        footer={
          activeEvent &&
          (activeEvent.processingStatus === "failed" ||
            activeEvent.processingStatus === "retrying") ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => retryExecutionEvent(activeEvent.id)}
            >
              <RefreshCw size={14} /> Replay Event (Simulated)
            </button>
          ) : undefined
        }
      >
        {activeEvent && (
          <>
            <div className="kv-grid">
              <div>
                <div className="kv-label">Processing Status</div>
                <div className="kv-value">
                  <StatusBadge status={activeEvent.processingStatus} />
                </div>
              </div>
              <div>
                <div className="kv-label">Retry Attempts</div>
                <div className="kv-value mono">
                  {activeEvent.retryCount} / {activeEvent.maxRetries}
                </div>
              </div>
              <div>
                <div className="kv-label">Occurred At</div>
                <div className="kv-value mono" style={{ fontSize: 12 }}>
                  {formatDateTimeUTC(activeEvent.occurredAt)}
                </div>
              </div>
              <div>
                <div className="kv-label">Received At</div>
                <div className="kv-value mono" style={{ fontSize: 12 }}>
                  {formatDateTimeUTC(activeEvent.receivedAt)}
                </div>
              </div>
            </div>

            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 8,
                }}
              >
                <span className="kv-label" style={{ margin: 0 }}>
                  Sanitized Event Payload
                </span>
                <CopyButton
                  value={JSON.stringify(activeEvent.payload, null, 2)}
                  label="Copy JSON"
                />
              </div>
              <pre className="code-block">
                {JSON.stringify(activeEvent.payload, null, 2)}
              </pre>
            </div>

            <div>
              <div className="kv-label" style={{ marginBottom: 8 }}>
                Processing History
              </div>
              <div className="timeline">
                {activeEvent.history.map((h) => (
                  <div
                    className="timeline-item"
                    key={`${h.attempt}-${h.timestamp}`}
                  >
                    <span
                      className={`timeline-dot${
                        h.status === "failed"
                          ? " err"
                          : h.status === "retrying"
                            ? " warn"
                            : ""
                      }`}
                    />
                    <div>
                      <div style={{ fontSize: 13 }}>
                        <strong>Attempt #{h.attempt}</strong>{" "}
                        <StatusBadge status={h.status} dot={false} />
                      </div>
                      <div className="cell-sub">{h.message}</div>
                      <div
                        className="mono"
                        style={{
                          fontSize: 11,
                          color: "var(--text-muted)",
                          marginTop: 2,
                        }}
                      >
                        {formatDateTimeUTC(h.timestamp)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </Drawer>
    </>
  );
}
