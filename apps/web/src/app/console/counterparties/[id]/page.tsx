"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Badge, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import {
  formatDateTimeUTC,
  formatDateUTC,
  formatMoney,
  formatStatusLabel,
} from "@/lib/format";
import { useDemoStore } from "@/lib/store";

export default function CounterpartyDetailPage() {
  const params = useParams<{ id: string }>();
  const { data } = useDemoStore();
  const cp = data.counterparties.find((c) => c.id === params.id);

  if (!cp) {
    return (
      <EmptyState
        title="Organization not found"
        description="This counterparty does not exist in the current demo workspace."
        action={
          <Link href="/console/counterparties" className="btn btn-sm">
            Back to counterparties
          </Link>
        }
      />
    );
  }

  const agreements = data.agreements.filter((a) => a.counterpartyId === cp.id);
  const transactions = data.transactions.filter(
    (t) => t.counterpartyId === cp.id,
  );
  const obligations = data.obligations.filter(
    (o) => o.responsibleOrgId === cp.id,
  );

  return (
    <>
      <PageHeader
        title={cp.name}
        subtitle={`${cp.legalName} · ${cp.reference}`}
        actions={
          <>
            <StatusBadge status={cp.status} />
            <Badge tone="info">{formatStatusLabel(cp.type)}</Badge>
            <Link href="/console/counterparties" className="btn btn-sm">
              <ArrowLeft size={13} /> Back
            </Link>
          </>
        }
      />

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Organization Profile</h2>
        </div>
        <div className="card-body">
          <div className="kv-grid">
            <div>
              <div className="kv-label">Primary Contact</div>
              <div className="kv-value">{cp.primaryContactName}</div>
              <div className="cell-sub">{cp.primaryContactRole}</div>
            </div>
            <div>
              <div className="kv-label">Country</div>
              <div className="kv-value">{cp.country}</div>
            </div>
            <div>
              <div className="kv-label">Connected ERP System</div>
              <div className="kv-value">{cp.erpSystem}</div>
            </div>
            <div>
              <div className="kv-label">Default Payment Terms</div>
              <div className="kv-value">{cp.paymentTermsDefault}</div>
            </div>
            <div>
              <div className="kv-label">Relationship Since</div>
              <div className="kv-value mono">
                {formatDateUTC(cp.relationshipSince)}
              </div>
            </div>
            <div>
              <div className="kv-label">Last Activity</div>
              <div className="kv-value mono">
                {formatDateTimeUTC(cp.lastActivityAt)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Agreements ({agreements.length})</h2>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Value</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {agreements.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <Link
                        href={`/console/agreements/${a.id}`}
                        className="ref-link"
                      >
                        {a.reference}
                      </Link>
                      <div className="cell-sub">{a.title}</div>
                    </td>
                    <td className="mono">{formatMoney(a.value)}</td>
                    <td>
                      <StatusBadge status={a.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Transactions ({transactions.length})</h2>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Stage</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      style={{
                        textAlign: "center",
                        color: "var(--text-muted)",
                      }}
                    >
                      No active transactions yet.
                    </td>
                  </tr>
                ) : (
                  transactions.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <Link
                          href={`/console/transactions/${t.id}`}
                          className="ref-link"
                        >
                          {t.reference}
                        </Link>
                        <div className="cell-sub">{t.title}</div>
                      </td>
                      <td>
                        <Badge tone="accent">{t.currentStage}</Badge>
                      </td>
                      <td>
                        <StatusBadge status={t.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            Assigned Obligations ({obligations.length})
          </h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Title</th>
                <th>Due</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {obligations.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    style={{ textAlign: "center", color: "var(--text-muted)" }}
                  >
                    No obligations assigned directly to this organization.
                  </td>
                </tr>
              ) : (
                obligations.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link
                        href={`/console/obligations/${o.id}`}
                        className="ref-link"
                      >
                        {o.reference}
                      </Link>
                    </td>
                    <td>{o.title}</td>
                    <td className="mono">{formatDateUTC(o.dueDate)}</td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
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
