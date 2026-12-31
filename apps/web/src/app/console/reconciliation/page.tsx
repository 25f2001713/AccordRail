"use client";

import { CheckCircle2, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Badge,
  Drawer,
  EmptyState,
  MetricCard,
  PageHeader,
  StatusBadge,
} from "@/components/ui";
import {
  formatDateTimeUTC,
  formatMoney,
  formatStatusLabel,
} from "@/lib/format";
import { useDemoStore } from "@/lib/store";
import type { ReconciliationCase } from "@/lib/types";

export default function ReconciliationPage() {
  const { data, updateReconciliationStatus } = useDemoStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<ReconciliationCase | null>(null);
  const [resolutionNote, setResolutionNote] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.reconciliationCases.filter((rc) => {
      if (statusFilter !== "all" && rc.status !== statusFilter) return false;
      if (!q) return true;
      return `${rc.runReference} ${rc.category} ${rc.explanation} ${rc.assignedTo}`
        .toLowerCase()
        .includes(q);
    });
  }, [data.reconciliationCases, query, statusFilter]);

  const activeCase = selected
    ? (data.reconciliationCases.find((c) => c.id === selected.id) ?? selected)
    : null;

  const totalMatched = data.reconciliationCases.reduce(
    (acc, r) => acc + r.matchedChecks,
    0,
  );
  const totalUnmatched = data.reconciliationCases.reduce(
    (acc, r) => acc + r.unmatchedChecks,
    0,
  );
  const openCount = data.reconciliationCases.filter(
    (r) => r.status === "open" || r.status === "investigating",
  ).length;
  const totalVariance = data.reconciliationCases
    .filter((r) => r.status !== "resolved")
    .reduce((acc, r) => acc + r.varianceAmount.minorUnits, 0);

  return (
    <>
      <PageHeader
        title="Reconciliation"
        subtitle="Deterministic comparisons across contracted terms, delivered quantities, accepted lots, and submitted invoices."
      />

      <div
        className="metrics-grid"
        style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}
      >
        <MetricCard
          label="Matched Checks"
          value={totalMatched}
          hint="Across recent runs"
          hintTone="ok"
        />
        <MetricCard
          label="Unmatched Checks"
          value={totalUnmatched}
          hint="Blocked from auto-approval"
          hintTone={totalUnmatched > 0 ? "err" : "ok"}
        />
        <MetricCard
          label="Open Exceptions"
          value={openCount}
          hint="Awaiting operator review"
          hintTone={openCount > 0 ? "warn" : "ok"}
        />
        <MetricCard
          label="Open Variance"
          value={formatMoney({ minorUnits: totalVariance, currency: "USD" })}
          hint="Exact minor-unit sum (demo)"
        />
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
                  placeholder="Search run, category, assignee..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <select
                className="select"
                aria-label="Filter by resolution status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="open">Open</option>
                <option value="investigating">Investigating</option>
                <option value="resolved">Resolved</option>
                <option value="escalated">Escalated</option>
              </select>
            </div>
            <Badge tone="neutral">{filtered.length} runs / cases</Badge>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No reconciliation cases found"
            description="Adjust filters to view resolved or open discrepancies."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Run Ref</th>
                  <th>Transaction</th>
                  <th>Category</th>
                  <th>Expected</th>
                  <th>Actual</th>
                  <th>Variance</th>
                  <th>Severity</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((rc) => {
                  const txn = data.transactions.find(
                    (t) => t.id === rc.transactionId,
                  );
                  return (
                    <tr
                      key={rc.id}
                      className="clickable"
                      onClick={() => {
                        setSelected(rc);
                        setResolutionNote(rc.resolutionNote ?? "");
                      }}
                    >
                      <td>
                        <span className="ref-link">{rc.runReference}</span>
                        <div className="cell-sub mono">{rc.ruleSetVersion}</div>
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
                          rc.transactionId
                        )}
                      </td>
                      <td>{formatStatusLabel(rc.category)}</td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {rc.expectedValue}
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {rc.actualValue}
                      </td>
                      <td className="mono" style={{ whiteSpace: "nowrap" }}>
                        {rc.varianceAmount.minorUnits > 0
                          ? formatMoney(rc.varianceAmount)
                          : "—"}
                      </td>
                      <td>
                        <StatusBadge status={rc.severity} dot={false} />
                      </td>
                      <td>
                        <StatusBadge status={rc.status} />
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
        open={Boolean(activeCase)}
        title={activeCase ? `Investigate ${activeCase.runReference}` : ""}
        subtitle={
          activeCase
            ? `${formatStatusLabel(activeCase.category)} · Rule set ${activeCase.ruleSetVersion}`
            : undefined
        }
        onClose={() => setSelected(null)}
        footer={
          activeCase && activeCase.status !== "resolved" ? (
            <>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  updateReconciliationStatus(
                    activeCase.id,
                    "investigating",
                    resolutionNote || "Marked investigating in demo workspace.",
                  )
                }
              >
                Mark Investigating
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  updateReconciliationStatus(
                    activeCase.id,
                    "resolved",
                    resolutionNote || "Resolution recorded in demo workspace.",
                  )
                }
              >
                <CheckCircle2 size={14} /> Record Resolution
              </button>
            </>
          ) : undefined
        }
      >
        {activeCase && (
          <>
            <div className="kv-grid">
              <div>
                <div className="kv-label">Status</div>
                <div className="kv-value">
                  <StatusBadge status={activeCase.status} />
                </div>
              </div>
              <div>
                <div className="kv-label">Severity</div>
                <div className="kv-value">
                  <StatusBadge status={activeCase.severity} dot={false} />
                </div>
              </div>
              <div>
                <div className="kv-label">Expected</div>
                <div className="kv-value mono" style={{ fontSize: 12.5 }}>
                  {activeCase.expectedValue}
                </div>
              </div>
              <div>
                <div className="kv-label">Actual</div>
                <div className="kv-value mono" style={{ fontSize: 12.5 }}>
                  {activeCase.actualValue}
                </div>
              </div>
              <div>
                <div className="kv-label">Assigned Operator</div>
                <div className="kv-value">{activeCase.assignedTo}</div>
              </div>
              <div>
                <div className="kv-label">Evaluated At</div>
                <div className="kv-value mono" style={{ fontSize: 12 }}>
                  {formatDateTimeUTC(activeCase.executedAt)}
                </div>
              </div>
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border)",
                background: "var(--surface-sunken)",
                fontSize: 13,
                lineHeight: 1.55,
              }}
            >
              {activeCase.explanation}
            </div>

            {activeCase.missingEvidenceNote && (
              <div className="notice-banner warn">
                {activeCase.missingEvidenceNote}
              </div>
            )}

            <div className="field">
              <label htmlFor="rec-note">Operator resolution note</label>
              <textarea
                id="rec-note"
                className="textarea"
                placeholder="Document credit memo reference, revised invoice, or exception rationale..."
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
              />
            </div>

            {activeCase.resolvedAt && (
              <div className="notice-banner">
                Resolved on {formatDateTimeUTC(activeCase.resolvedAt)} —
                original discrepancy remains preserved in history.
              </div>
            )}
          </>
        )}
      </Drawer>
    </>
  );
}
