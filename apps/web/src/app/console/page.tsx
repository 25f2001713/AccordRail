"use client";

import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  CheckSquare,
  FileCheck2,
  FileText,
  Landmark,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  ExecutionPerformanceChart,
  SettlementVolumeChart,
} from "@/components/charts/OverviewCharts";
import {
  Badge,
  MetricCard,
  PageHeader,
  ProgressBar,
  StatusBadge,
} from "@/components/ui";
import {
  formatDateTimeUTC,
  formatDateUTC,
  formatMoney,
  sumMoneyMinor,
} from "@/lib/format";
import { useDemoStore } from "@/lib/store";

export default function ConsoleOverviewPage() {
  const { data, getCounterpartyName } = useDemoStore();
  const [range, setRange] = useState<"3m" | "6m">("6m");

  const activeAgreements = data.agreements.filter(
    (a) => a.status === "active" || a.status === "expiring",
  ).length;
  const activeObligations = data.obligations.filter(
    (o) => o.status !== "completed",
  ).length;
  const txnsInProgress = data.transactions.filter(
    (t) => t.status !== "settled" && t.status !== "cancelled",
  ).length;
  const pendingEvidence = data.evidence.filter(
    (e) =>
      e.verificationStatus === "submitted" ||
      e.verificationStatus === "under_review",
  ).length;
  const openExceptions = data.reconciliationCases.filter(
    (c) => c.status === "open" || c.status === "investigating",
  );
  const totalExpectedSettlement = sumMoneyMinor(
    data.settlements.map((s) => s.expectedAmount),
    "USD",
  );

  const stageCounts = [
    { key: "agreement", label: "Agreement" },
    { key: "obligation", label: "Obligation" },
    { key: "execution", label: "Execution" },
    { key: "evidence", label: "Evidence" },
    { key: "reconciliation", label: "Reconciliation" },
    { key: "settlement", label: "Settlement" },
  ].map((s) => ({
    ...s,
    count: data.transactions.filter((t) => t.currentStage === s.key).length,
  }));

  const upcomingObligations = [...data.obligations]
    .filter((o) => o.status !== "completed")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  return (
    <>
      <PageHeader
        title="Operations Overview"
        subtitle="Cross-organization snapshot of agreements, execution, evidence, exceptions, and settlement readiness."
        actions={
          <>
            <select
              className="select"
              aria-label="Chart date range"
              value={range}
              onChange={(e) => setRange(e.target.value as "3m" | "6m")}
            >
              <option value="3m">Last 3 months</option>
              <option value="6m">Last 6 months</option>
            </select>
            <Link href="/console/agreements" className="btn btn-primary">
              Manage Agreements <ArrowRight size={14} />
            </Link>
          </>
        }
      />

      <div className="metrics-grid">
        <MetricCard
          label="Active Agreements"
          value={activeAgreements}
          hint={`${data.agreements.length} total versioned`}
          icon={<FileText size={14} />}
        />
        <MetricCard
          label="Active Obligations"
          value={activeObligations}
          hint={`${data.obligations.filter((o) => o.status === "overdue").length} overdue`}
          hintTone={
            data.obligations.some((o) => o.status === "overdue") ? "err" : "ok"
          }
          icon={<CheckSquare size={14} />}
        />
        <MetricCard
          label="Transactions Active"
          value={txnsInProgress}
          hint="Across 6 lifecycle stages"
          icon={<ArrowLeftRight size={14} />}
        />
        <MetricCard
          label="Pending Evidence"
          value={pendingEvidence}
          hint="Awaiting review"
          hintTone={pendingEvidence > 0 ? "warn" : "ok"}
          icon={<FileCheck2 size={14} />}
        />
        <MetricCard
          label="Open Exceptions"
          value={openExceptions.length}
          hint={`${openExceptions.filter((e) => e.severity === "high").length} high severity`}
          hintTone={openExceptions.length > 0 ? "err" : "ok"}
          icon={<AlertTriangle size={14} />}
        />
        <MetricCard
          label="Settlement Pipeline"
          value={formatMoney(totalExpectedSettlement, { compact: true })}
          hint="Expected basis (demo)"
          icon={<Landmark size={14} />}
        />
      </div>

      {/* Transaction lifecycle distribution */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Transaction Lifecycle Distribution</h2>
            <p className="card-description">
              Current stage of active and completed commercial transactions
            </p>
          </div>
          <Link href="/console/transactions" className="btn btn-sm">
            View all transactions
          </Link>
        </div>
        <div className="card-body">
          <div className="lifecycle-rail">
            {stageCounts.map((stage, idx) => (
              <Link
                key={stage.key}
                href={`/console/transactions?stage=${stage.key}`}
                className={`stage-node${
                  stage.key === "reconciliation" && openExceptions.length > 0
                    ? " blocked"
                    : stage.count > 0
                      ? " active"
                      : ""
                }`}
              >
                <div className="stage-node-head">
                  <span>0{idx + 1}</span>
                  <span>
                    {stage.count} txn{stage.count === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="stage-node-label">{stage.label}</div>
                <div className="stage-node-summary">
                  {stage.count === 0
                    ? "No transactions currently waiting here"
                    : `Inspect ${stage.label.toLowerCase()} stage`}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid-asymmetric">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                Settlement Volume (Confirmed vs Held)
              </h2>
              <p className="card-description">
                Simulated monthly USD totals derived from demo reconciliation
                outcomes
              </p>
            </div>
            <Badge tone="accent">{range === "3m" ? "3M" : "6M"}</Badge>
          </div>
          <div className="card-body">
            <SettlementVolumeChart range={range} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Execution Performance</h2>
              <p className="card-description">
                On-time fulfilment vs first-pass invoice match rate (demo)
              </p>
            </div>
          </div>
          <div className="card-body">
            <ExecutionPerformanceChart />
          </div>
        </div>
      </div>

      {/* Exception Queue + Upcoming Obligations */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Exception Queue</h2>
              <p className="card-description">
                Discrepancies blocking settlement approval
              </p>
            </div>
            <Link href="/console/reconciliation" className="btn btn-sm">
              Investigate
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Run / Issue</th>
                  <th>Severity</th>
                  <th>Variance</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {openExceptions.map((exc) => (
                  <tr key={exc.id}>
                    <td>
                      <Link href="/console/reconciliation" className="ref-link">
                        {exc.runReference}
                      </Link>
                      <div className="cell-sub">
                        {exc.category.replaceAll("_", " ")}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={exc.severity} dot={false} />
                    </td>
                    <td className="mono">
                      {exc.varianceAmount.minorUnits > 0
                        ? formatMoney(exc.varianceAmount)
                        : "Evidence gate"}
                    </td>
                    <td>
                      <StatusBadge status={exc.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Upcoming Obligations</h2>
              <p className="card-description">
                Next deadlines across participating organizations
              </p>
            </div>
            <Link href="/console/obligations" className="btn btn-sm">
              All obligations
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Obligation</th>
                  <th>Due</th>
                  <th>Progress</th>
                </tr>
              </thead>
              <tbody>
                {upcomingObligations.map((obl) => (
                  <tr key={obl.id}>
                    <td>
                      <Link
                        href={`/console/obligations/${obl.id}`}
                        className="ref-link"
                      >
                        {obl.reference}
                      </Link>
                      <div className="cell-sub">{obl.title}</div>
                    </td>
                    <td
                      className="mono"
                      style={{ fontSize: 12, whiteSpace: "nowrap" }}
                    >
                      {formatDateUTC(obl.dueDate)}
                    </td>
                    <td>
                      <ProgressBar
                        percent={obl.completionPercent}
                        tone={
                          obl.status === "disputed" || obl.status === "overdue"
                            ? "err"
                            : obl.status === "partially_completed"
                              ? "warn"
                              : "accent"
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recent Activity + Counterparty Activity */}
      <div className="grid-asymmetric">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Activity</h2>
            <span
              className="mono"
              style={{ fontSize: 11, color: "var(--text-muted)" }}
            >
              AUDIT TIMELINE (DEMO)
            </span>
          </div>
          <div className="card-body">
            <div className="timeline">
              {data.activity.slice(0, 6).map((item) => (
                <div className="timeline-item" key={item.id}>
                  <span
                    className={`timeline-dot${
                      item.resourceType === "reconciliation" ? " err" : ""
                    }`}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13 }}>
                      <strong>{item.actor}</strong>{" "}
                      <span style={{ color: "var(--text-secondary)" }}>
                        ({item.orgName}) — {item.action}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: 10,
                        marginTop: 4,
                        fontSize: 11.5,
                        color: "var(--text-muted)",
                      }}
                    >
                      <Link href={item.href} className="ref-link">
                        {item.resourceRef}
                      </Link>
                      <span className="mono">
                        {formatDateTimeUTC(item.timestamp)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Counterparty Activity</h2>
            <Link href="/console/counterparties" className="btn btn-sm">
              Directory
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Organization</th>
                  <th>Status</th>
                  <th>Txns</th>
                </tr>
              </thead>
              <tbody>
                {data.counterparties.slice(0, 5).map((cp) => {
                  const txCount = data.transactions.filter(
                    (t) => t.counterpartyId === cp.id,
                  ).length;
                  return (
                    <tr key={cp.id}>
                      <td>
                        <Link
                          href={`/console/counterparties/${cp.id}`}
                          className="cell-primary"
                          style={{ color: "var(--accent-ink)" }}
                        >
                          {getCounterpartyName(cp.id)}
                        </Link>
                        <div className="cell-sub">{cp.erpSystem}</div>
                      </td>
                      <td>
                        <StatusBadge status={cp.status} />
                      </td>
                      <td className="mono">{txCount}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
