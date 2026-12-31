"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Badge,
  EmptyState,
  PageHeader,
  ProgressBar,
  StatusBadge,
} from "@/components/ui";
import { formatDateUTC, isDueWithinDays } from "@/lib/format";
import { useDemoStore } from "@/lib/store";

export default function ObligationsPage() {
  const router = useRouter();
  const { data, getAgreementById, getCounterpartyName } = useDemoStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dueFilter, setDueFilter] = useState("all");
  const [orgFilter, setOrgFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.obligations.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (orgFilter !== "all" && o.responsibleOrgId !== orgFilter) return false;
      if (dueFilter === "7d" && !isDueWithinDays(o.dueDate, 7)) return false;
      if (dueFilter === "14d" && !isDueWithinDays(o.dueDate, 14)) return false;
      if (dueFilter === "overdue" && o.status !== "overdue") return false;
      if (!q) return true;
      return `${o.reference} ${o.title} ${o.description} ${getCounterpartyName(o.responsibleOrgId)}`
        .toLowerCase()
        .includes(q);
    });
  }, [
    data.obligations,
    query,
    statusFilter,
    dueFilter,
    orgFilter,
    getCounterpartyName,
  ]);

  const orgOptions = Array.from(
    new Set(data.obligations.map((o) => o.responsibleOrgId)),
  );

  return (
    <>
      <PageHeader
        title="Obligations"
        subtitle="Track contractual responsibilities, expected quantities, deadlines, and supporting evidence across organizations."
      />

      <div className="card">
        <div className="card-header">
          <div className="toolbar" style={{ width: "100%" }}>
            <div className="toolbar-group">
              <div className="input-with-icon">
                <Search size={14} />
                <input
                  type="search"
                  className="input"
                  placeholder="Search obligations..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <select
                className="select"
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="partially_completed">Partially Completed</option>
                <option value="completed">Completed</option>
                <option value="overdue">Overdue</option>
                <option value="disputed">Disputed</option>
              </select>
              <select
                className="select"
                aria-label="Filter by due window"
                value={dueFilter}
                onChange={(e) => setDueFilter(e.target.value)}
              >
                <option value="all">All due dates</option>
                <option value="7d">Due within 7 days</option>
                <option value="14d">Due within 14 days</option>
                <option value="overdue">Overdue only</option>
              </select>
              <select
                className="select"
                aria-label="Filter by responsible organization"
                value={orgFilter}
                onChange={(e) => setOrgFilter(e.target.value)}
              >
                <option value="all">All organizations</option>
                {orgOptions.map((orgId) => (
                  <option key={orgId} value={orgId}>
                    {getCounterpartyName(orgId)}
                  </option>
                ))}
              </select>
            </div>
            <Badge tone="neutral">{filtered.length} obligations</Badge>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No obligations found"
            description="Adjust filters to view obligations across other statuses or counterparties."
            action={
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setQuery("");
                  setStatusFilter("all");
                  setDueFilter("all");
                  setOrgFilter("all");
                }}
              >
                Reset filters
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Obligation</th>
                  <th>Agreement</th>
                  <th>Responsible Org</th>
                  <th>Priority</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Completion</th>
                  <th>Evidence</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((obl) => {
                  const agr = getAgreementById(obl.agreementId);
                  return (
                    <tr
                      key={obl.id}
                      className="clickable"
                      onClick={() =>
                        router.push(`/console/obligations/${obl.id}`)
                      }
                    >
                      <td>
                        <Link
                          href={`/console/obligations/${obl.id}`}
                          className="ref-link"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {obl.reference}
                        </Link>
                        <div className="cell-sub">{obl.title}</div>
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {agr?.reference ?? obl.agreementId}
                      </td>
                      <td>{getCounterpartyName(obl.responsibleOrgId)}</td>
                      <td>
                        <StatusBadge status={obl.priority} dot={false} />
                      </td>
                      <td
                        className="mono"
                        style={{ fontSize: 12, whiteSpace: "nowrap" }}
                      >
                        {formatDateUTC(obl.dueDate)}
                      </td>
                      <td>
                        <StatusBadge status={obl.status} />
                      </td>
                      <td>
                        <ProgressBar
                          percent={obl.completionPercent}
                          tone={
                            obl.status === "disputed" ||
                            obl.status === "overdue"
                              ? "err"
                              : obl.status === "partially_completed"
                                ? "warn"
                                : "accent"
                          }
                        />
                      </td>
                      <td className="mono">{obl.evidenceIds.length}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
