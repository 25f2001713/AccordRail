"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Badge, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { formatDateTimeUTC, formatStatusLabel } from "@/lib/format";
import { useDemoStore } from "@/lib/store";

export default function CounterpartiesPage() {
  const router = useRouter();
  const { data } = useDemoStore();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.counterparties.filter((cp) => {
      if (typeFilter !== "all" && cp.type !== typeFilter) return false;
      if (!q) return true;
      return `${cp.name} ${cp.reference} ${cp.country} ${cp.erpSystem}`
        .toLowerCase()
        .includes(q);
    });
  }, [data.counterparties, query, typeFilter]);

  return (
    <>
      <PageHeader
        title="Counterparties"
        subtitle="Participating buyer, supplier, logistics, and distribution organizations across shared commercial workflows."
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
                  placeholder="Search organization, ref, ERP..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <select
                className="select"
                aria-label="Filter by organization type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All types</option>
                <option value="supplier">Supplier</option>
                <option value="logistics">Logistics</option>
                <option value="distributor">Distributor</option>
                <option value="buyer">Buyer</option>
              </select>
            </div>
            <Badge tone="neutral">{filtered.length} organizations</Badge>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No counterparties match your search"
            description="Clear filters to view all demo organizations."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Organization</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Agreements</th>
                  <th>Transactions</th>
                  <th>Open Obligations</th>
                  <th>ERP</th>
                  <th>Recent Activity</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((cp) => {
                  const agrCount = data.agreements.filter(
                    (a) => a.counterpartyId === cp.id,
                  ).length;
                  const txnCount = data.transactions.filter(
                    (t) => t.counterpartyId === cp.id,
                  ).length;
                  const openObls = data.obligations.filter(
                    (o) =>
                      o.responsibleOrgId === cp.id && o.status !== "completed",
                  ).length;
                  return (
                    <tr
                      key={cp.id}
                      className="clickable"
                      onClick={() =>
                        router.push(`/console/counterparties/${cp.id}`)
                      }
                    >
                      <td>
                        <Link
                          href={`/console/counterparties/${cp.id}`}
                          className="cell-primary"
                          style={{ color: "var(--accent-ink)" }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {cp.name}
                        </Link>
                        <div className="cell-sub mono">
                          {cp.reference} · {cp.country}
                        </div>
                      </td>
                      <td>{formatStatusLabel(cp.type)}</td>
                      <td>
                        <StatusBadge status={cp.status} />
                      </td>
                      <td className="mono">{agrCount}</td>
                      <td className="mono">{txnCount}</td>
                      <td className="mono">{openObls}</td>
                      <td>{cp.erpSystem}</td>
                      <td
                        className="mono"
                        style={{ fontSize: 12, whiteSpace: "nowrap" }}
                      >
                        {formatDateTimeUTC(cp.lastActivityAt)}
                      </td>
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
