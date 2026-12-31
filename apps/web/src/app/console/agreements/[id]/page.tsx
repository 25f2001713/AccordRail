"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import {
  Badge,
  EmptyState,
  PageHeader,
  ProgressBar,
  StatusBadge,
  Tabs,
} from "@/components/ui";
import { formatDateTimeUTC, formatDateUTC, formatMoney } from "@/lib/format";
import { useDemoStore } from "@/lib/store";

export default function AgreementDetailPage() {
  const params = useParams<{ id: string }>();
  const { data, getAgreementById, getCounterpartyName } = useDemoStore();
  const [tab, setTab] = useState("overview");

  const agreement = getAgreementById(params.id);
  if (!agreement) {
    return (
      <EmptyState
        title="Agreement not found"
        description="The requested agreement does not exist in the current demo workspace."
        action={
          <Link href="/console/agreements" className="btn btn-sm">
            Back to agreements
          </Link>
        }
      />
    );
  }

  const counterparty = data.counterparties.find(
    (c) => c.id === agreement.counterpartyId,
  );
  const obligations = data.obligations.filter(
    (o) => o.agreementId === agreement.id,
  );
  const transactions = data.transactions.filter(
    (t) => t.agreementId === agreement.id,
  );
  const txnIds = new Set(transactions.map((t) => t.id));
  const evidence = data.evidence.filter((e) => txnIds.has(e.transactionId));
  const events = data.events.filter((e) => txnIds.has(e.transactionId));
  const latestVersion =
    agreement.versions[agreement.versions.length - 1] ?? agreement.versions[0];

  return (
    <>
      <PageHeader
        title={`${agreement.reference} — ${agreement.title}`}
        subtitle={`Versioned commercial agreement with ${getCounterpartyName(agreement.counterpartyId)}. Historical versions remain immutable.`}
        actions={
          <>
            <StatusBadge status={agreement.status} />
            <Badge tone="accent">Current: v{agreement.currentVersion}</Badge>
            <Link href="/console/agreements" className="btn btn-sm">
              <ArrowLeft size={13} /> Back
            </Link>
          </>
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          { key: "overview", label: "Overview" },
          { key: "parties", label: "Parties" },
          {
            key: "terms",
            label: "Terms & Versions",
            count: agreement.versions.length,
          },
          {
            key: "obligations",
            label: "Obligations",
            count: obligations.length,
          },
          {
            key: "execution",
            label: "Execution History",
            count: transactions.length,
          },
          { key: "evidence", label: "Evidence", count: evidence.length },
          { key: "timeline", label: "Activity Timeline" },
        ]}
      />

      {tab === "overview" && (
        <div className="grid-asymmetric">
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Agreement Summary</h2>
            </div>
            <div className="card-body">
              <div className="kv-grid">
                <div>
                  <div className="kv-label">Reference</div>
                  <div className="kv-value mono">{agreement.reference}</div>
                </div>
                <div>
                  <div className="kv-label">Contract Value</div>
                  <div className="kv-value mono">
                    {formatMoney(agreement.value, { includeCode: true })}
                  </div>
                </div>
                <div>
                  <div className="kv-label">Effective Window</div>
                  <div className="kv-value mono">
                    {formatDateUTC(agreement.effectiveDate)} →{" "}
                    {formatDateUTC(agreement.expiryDate)}
                  </div>
                </div>
                <div>
                  <div className="kv-label">Owner</div>
                  <div className="kv-value">{agreement.owner}</div>
                </div>
                <div>
                  <div className="kv-label">Category</div>
                  <div className="kv-value">{agreement.category}</div>
                </div>
                <div>
                  <div className="kv-label">Active Payment Terms</div>
                  <div className="kv-value">{latestVersion.paymentTerms}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Linked Execution</h2>
            </div>
            <div
              className="card-body"
              style={{ display: "flex", flexDirection: "column", gap: 10 }}
            >
              {transactions.length === 0 ? (
                <p
                  style={{
                    margin: 0,
                    fontSize: 13,
                    color: "var(--text-muted)",
                  }}
                >
                  No transactions have been instantiated from this agreement
                  yet.
                </p>
              ) : (
                transactions.map((txn) => (
                  <Link
                    key={txn.id}
                    href={`/console/transactions/${txn.id}`}
                    style={{
                      padding: 12,
                      borderRadius: "var(--radius-md)",
                      border: "1px solid var(--border)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div className="ref-link">{txn.reference}</div>
                      <div className="cell-sub">
                        Pinned to v{txn.agreementVersion} · {txn.title}
                      </div>
                    </div>
                    <StatusBadge status={txn.status} />
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "parties" && (
        <div className="grid-2">
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Buyer Organization</h2>
              <Badge tone="accent">Buyer</Badge>
            </div>
            <div className="card-body">
              <div className="kv-grid">
                <div>
                  <div className="kv-label">Organization</div>
                  <div className="kv-value">
                    {getCounterpartyName(agreement.buyerOrgId)}
                  </div>
                </div>
                <div>
                  <div className="kv-label">Tenant Ref</div>
                  <div className="kv-value mono">{agreement.buyerOrgId}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Counterparty Organization</h2>
              <Badge tone="info">{counterparty?.type ?? "counterparty"}</Badge>
            </div>
            <div className="card-body">
              <div className="kv-grid">
                <div>
                  <div className="kv-label">Organization</div>
                  <div className="kv-value">
                    {counterparty ? (
                      <Link
                        href={`/console/counterparties/${counterparty.id}`}
                        className="ref-link"
                      >
                        {counterparty.name}
                      </Link>
                    ) : (
                      getCounterpartyName(agreement.supplierOrgId)
                    )}
                  </div>
                </div>
                <div>
                  <div className="kv-label">Primary Contact</div>
                  <div className="kv-value">
                    {counterparty?.primaryContactName ?? "—"}
                  </div>
                </div>
                <div>
                  <div className="kv-label">Connected ERP</div>
                  <div className="kv-value">
                    {counterparty?.erpSystem ?? "—"}
                  </div>
                </div>
                <div>
                  <div className="kv-label">Country</div>
                  <div className="kv-value">{counterparty?.country ?? "—"}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "terms" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {[...agreement.versions].reverse().map((v) => (
            <div className="card" key={v.version}>
              <div className="card-header">
                <div>
                  <h2 className="card-title">
                    Version {v.version}{" "}
                    {v.version === agreement.currentVersion && (
                      <Badge tone="accent">Active</Badge>
                    )}
                  </h2>
                  <p className="card-description">
                    Effective {formatDateUTC(v.effectiveAt)} · Author:{" "}
                    {v.createdBy}
                  </p>
                </div>
              </div>
              <div
                className="card-body"
                style={{ display: "flex", flexDirection: "column", gap: 14 }}
              >
                <p style={{ margin: 0, fontSize: 13 }}>{v.changeSummary}</p>
                <div className="kv-grid">
                  <div>
                    <div className="kv-label">Payment Terms</div>
                    <div className="kv-value">{v.paymentTerms}</div>
                  </div>
                  <div>
                    <div className="kv-label">Delivery Criteria</div>
                    <div className="kv-value">{v.deliveryCriteria}</div>
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <div className="kv-label">Acceptance Criteria</div>
                    <div className="kv-value">{v.acceptanceCriteria}</div>
                  </div>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>SKU</th>
                        <th>Description</th>
                        <th>Quantity</th>
                        <th>Unit Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {v.lineItems.map((item) => (
                        <tr key={item.sku}>
                          <td className="mono">{item.sku}</td>
                          <td>{item.description}</td>
                          <td className="mono">
                            {item.quantity.toLocaleString("en-US")} {item.unit}
                          </td>
                          <td className="mono">
                            {formatMoney(item.unitPrice, { includeCode: true })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "obligations" && (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Description</th>
                  <th>Responsible</th>
                  <th>Due</th>
                  <th>Status</th>
                  <th>Progress</th>
                </tr>
              </thead>
              <tbody>
                {obligations.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{
                        color: "var(--text-muted)",
                        textAlign: "center",
                      }}
                    >
                      No obligations generated yet.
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
                      <td>{getCounterpartyName(o.responsibleOrgId)}</td>
                      <td className="mono">{formatDateUTC(o.dueDate)}</td>
                      <td>
                        <StatusBadge status={o.status} />
                      </td>
                      <td>
                        <ProgressBar percent={o.completionPercent} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "execution" && (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Pinned Version</th>
                  <th>Stage</th>
                  <th>Status</th>
                  <th>Last Activity</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      style={{
                        color: "var(--text-muted)",
                        textAlign: "center",
                      }}
                    >
                      No execution history yet.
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
                      <td className="mono">v{t.agreementVersion}</td>
                      <td>
                        <Badge tone="accent">{t.currentStage}</Badge>
                      </td>
                      <td>
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="mono">
                        {formatDateTimeUTC(t.lastActivityAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "evidence" && (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Title</th>
                  <th>File</th>
                  <th>Status</th>
                  <th>Uploaded</th>
                </tr>
              </thead>
              <tbody>
                {evidence.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      style={{
                        color: "var(--text-muted)",
                        textAlign: "center",
                      }}
                    >
                      No evidence attached yet.
                    </td>
                  </tr>
                ) : (
                  evidence.map((ev) => (
                    <tr key={ev.id}>
                      <td className="mono">{ev.reference}</td>
                      <td>{ev.title}</td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {ev.fileName}
                      </td>
                      <td>
                        <StatusBadge status={ev.verificationStatus} />
                      </td>
                      <td className="mono">
                        {formatDateTimeUTC(ev.uploadedAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "timeline" && (
        <div className="card">
          <div className="card-body">
            <div className="timeline">
              {agreement.versions.map((v) => (
                <div className="timeline-item" key={`v-${v.version}`}>
                  <span className="timeline-dot" />
                  <div>
                    <div style={{ fontSize: 13 }}>
                      <strong>Version {v.version} published</strong> by{" "}
                      {v.createdBy}
                    </div>
                    <div className="cell-sub">{v.changeSummary}</div>
                    <div
                      className="mono"
                      style={{
                        fontSize: 11,
                        color: "var(--text-muted)",
                        marginTop: 3,
                      }}
                    >
                      {formatDateTimeUTC(v.effectiveAt)}
                    </div>
                  </div>
                </div>
              ))}
              {events.map((ev) => (
                <div className="timeline-item" key={ev.id}>
                  <span
                    className={`timeline-dot${
                      ev.processingStatus === "failed" ? " err" : ""
                    }`}
                  />
                  <div>
                    <div style={{ fontSize: 13 }}>
                      <span className="mono">{ev.eventType}</span> from{" "}
                      {ev.sourceSystem}
                    </div>
                    <div
                      className="mono"
                      style={{
                        fontSize: 11,
                        color: "var(--text-muted)",
                        marginTop: 3,
                      }}
                    >
                      {formatDateTimeUTC(ev.occurredAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
