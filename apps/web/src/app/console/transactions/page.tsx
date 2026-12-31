"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { Badge, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { formatDateTimeUTC, formatDateUTC, formatMoney } from "@/lib/format";
import { useDemoStore } from "@/lib/store";

function TransactionsTableInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialStage = searchParams.get("stage") ?? "all";

  const { data, getAgreementById, getCounterpartyName } = useDemoStore();
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState(initialStage);
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.transactions.filter((t) => {
      if (stageFilter !== "all" && t.currentStage !== stageFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (!q) return true;
      const agr = getAgreementById(t.agreementId);
      return `${t.reference} ${t.title} ${agr?.reference ?? ""} ${getCounterpartyName(t.counterpartyId)}`
        .toLowerCase()
        .includes(q);
    });
  }, [
    data.transactions,
    query,
    stageFilter,
    statusFilter,
    getAgreementById,
    getCounterpartyName,
  ]);

  return (
    <div className="card">
      <div className="card-header">
        <div className="toolbar" style={{ width: "100%" }}>
          <div className="toolbar-group">
            <div className="input-with-icon">
              <Search size={14} />
              <input
                type="search"
                className="input"
                placeholder="Search transactions..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <select
              className="select"
              aria-label="Filter by lifecycle stage"
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
            >
              <option value="all">All stages</option>
              <option value="agreement">Agreement</option>
              <option value="obligation">Obligation</option>
              <option value="execution">Execution</option>
              <option value="evidence">Evidence</option>
              <option value="reconciliation">Reconciliation</option>
              <option value="settlement">Settlement</option>
            </select>
            <select
              className="select"
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="in_fulfilment">In Fulfilment</option>
              <option value="reconciling">Reconciling</option>
              <option value="exception">Exception</option>
              <option value="ready_for_settlement">Ready For Settlement</option>
              <option value="settled">Settled</option>
            </select>
          </div>
          <Badge tone="neutral">{filtered.length} transactions</Badge>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No transactions match these filters"
          description="Clear filters to inspect all demo commercial transactions."
          action={
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setQuery("");
                setStageFilter("all");
                setStatusFilter("all");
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
                <th>Transaction</th>
                <th>Agreement</th>
                <th>Counterparty</th>
                <th>Value</th>
                <th>Current Stage</th>
                <th>Status</th>
                <th>Created</th>
                <th>Last Activity</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((txn) => {
                const agr = getAgreementById(txn.agreementId);
                return (
                  <tr
                    key={txn.id}
                    className="clickable"
                    onClick={() =>
                      router.push(`/console/transactions/${txn.id}`)
                    }
                  >
                    <td>
                      <Link
                        href={`/console/transactions/${txn.id}`}
                        className="ref-link"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {txn.reference}
                      </Link>
                      <div className="cell-sub">{txn.title}</div>
                    </td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {agr?.reference ?? txn.agreementId}
                      <div className="cell-sub">v{txn.agreementVersion}</div>
                    </td>
                    <td>{getCounterpartyName(txn.counterpartyId)}</td>
                    <td className="mono" style={{ whiteSpace: "nowrap" }}>
                      {formatMoney(txn.value)}
                    </td>
                    <td>
                      <Badge
                        tone={txn.status === "exception" ? "err" : "accent"}
                      >
                        {txn.currentStage}
                      </Badge>
                    </td>
                    <td>
                      <StatusBadge status={txn.status} />
                    </td>
                    <td
                      className="mono"
                      style={{ fontSize: 12, whiteSpace: "nowrap" }}
                    >
                      {formatDateUTC(txn.createdAt)}
                    </td>
                    <td
                      className="mono"
                      style={{ fontSize: 12, whiteSpace: "nowrap" }}
                    >
                      {formatDateTimeUTC(txn.lastActivityAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function TransactionsPage() {
  return (
    <>
      <PageHeader
        title="Transactions"
        subtitle="End-to-end commercial execution instances pinned to exact agreement versions."
      />
      <Suspense
        fallback={
          <div className="card">
            <div className="card-body" style={{ color: "var(--text-muted)" }}>
              Loading transactions...
            </div>
          </div>
        }
      >
        <TransactionsTableInner />
      </Suspense>
    </>
  );
}
