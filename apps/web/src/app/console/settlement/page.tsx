"use client";

import { Landmark, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Drawer, MetricCard, PageHeader, StatusBadge } from "@/components/ui";
import {
  formatDateTimeUTC,
  formatDateUTC,
  formatMoney,
  subtractMoney,
  sumMoneyMinor,
} from "@/lib/format";
import { useDemoStore } from "@/lib/store";
import type { SettlementRecord } from "@/lib/types";

export default function SettlementPage() {
  const { data, getCounterpartyName, advanceSettlementStatus } = useDemoStore();
  const [selected, setSelected] = useState<SettlementRecord | null>(null);

  const activeSettlement = selected
    ? (data.settlements.find((s) => s.id === selected.id) ?? selected)
    : null;

  const expectedTotal = sumMoneyMinor(
    data.settlements.map((s) => s.expectedAmount),
    "USD",
  );
  const confirmedTotal = sumMoneyMinor(
    data.settlements.map((s) => s.confirmedAmount),
    "USD",
  );
  const outstandingTotal = subtractMoney(expectedTotal, confirmedTotal);

  return (
    <>
      <PageHeader
        title="Settlement"
        subtitle="Approved financial basis and idempotent handoff instructions for downstream ERP or treasury systems."
      />

      <div className="notice-banner warn">
        <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>No fund custody or real payment execution:</strong> AccordRail
          coordinates settlement instructions and external confirmation status
          only. All approvals and handoffs below are simulated in demo state.
        </div>
      </div>

      <div
        className="metrics-grid"
        style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}
      >
        <MetricCard
          label="Total Expected"
          value={formatMoney(expectedTotal, { includeCode: true })}
          icon={<Landmark size={14} />}
        />
        <MetricCard
          label="Confirmed Externally"
          value={formatMoney(confirmedTotal, { includeCode: true })}
          hintTone="ok"
        />
        <MetricCard
          label="Outstanding Balance"
          value={formatMoney(outstandingTotal, { includeCode: true })}
          hint="Includes drafts and holds"
        />
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Settlement Ref</th>
                <th>Transaction</th>
                <th>Counterparty</th>
                <th>Expected</th>
                <th>Confirmed</th>
                <th>Outstanding</th>
                <th>Scheduled</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.settlements.map((stl) => {
                const txn = data.transactions.find(
                  (t) => t.id === stl.transactionId,
                );
                const balance = subtractMoney(
                  stl.expectedAmount,
                  stl.confirmedAmount,
                );
                return (
                  <tr
                    key={stl.id}
                    className="clickable"
                    onClick={() => setSelected(stl)}
                  >
                    <td className="mono" style={{ color: "var(--accent-ink)" }}>
                      {stl.reference}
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
                        stl.transactionId
                      )}
                    </td>
                    <td>{getCounterpartyName(stl.counterpartyId)}</td>
                    <td className="mono">{formatMoney(stl.expectedAmount)}</td>
                    <td className="mono">{formatMoney(stl.confirmedAmount)}</td>
                    <td className="mono">{formatMoney(balance)}</td>
                    <td
                      className="mono"
                      style={{ fontSize: 12, whiteSpace: "nowrap" }}
                    >
                      {formatDateUTC(stl.scheduledDate)}
                    </td>
                    <td>
                      <StatusBadge status={stl.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Drawer
        open={Boolean(activeSettlement)}
        title={activeSettlement?.reference ?? ""}
        subtitle={
          activeSettlement
            ? `Idempotency key: ${activeSettlement.idempotencyKey}`
            : undefined
        }
        onClose={() => setSelected(null)}
        footer={
          activeSettlement && activeSettlement.status === "pending_approval" ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                advanceSettlementStatus(
                  activeSettlement.id,
                  "handed_off",
                  "Simulated approval & handoff recorded (no payment sent).",
                )
              }
            >
              Simulate Approve & Handoff
            </button>
          ) : activeSettlement && activeSettlement.status === "handed_off" ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                advanceSettlementStatus(
                  activeSettlement.id,
                  "confirmed",
                  "Simulated external payment confirmation recorded.",
                )
              }
            >
              Simulate External Confirmation
            </button>
          ) : undefined
        }
      >
        {activeSettlement && (
          <>
            <div className="kv-grid">
              <div>
                <div className="kv-label">Status</div>
                <div className="kv-value">
                  <StatusBadge status={activeSettlement.status} />
                </div>
              </div>
              <div>
                <div className="kv-label">External System</div>
                <div className="kv-value">
                  {activeSettlement.externalSystem}
                </div>
              </div>
              <div>
                <div className="kv-label">Expected Amount</div>
                <div className="kv-value mono">
                  {formatMoney(activeSettlement.expectedAmount, {
                    includeCode: true,
                  })}
                </div>
              </div>
              <div>
                <div className="kv-label">Confirmed Amount</div>
                <div className="kv-value mono">
                  {formatMoney(activeSettlement.confirmedAmount, {
                    includeCode: true,
                  })}
                </div>
              </div>
              <div>
                <div className="kv-label">Approval Gate</div>
                <div className="kv-value">
                  {activeSettlement.approvalRequiredFrom}
                </div>
              </div>
              <div>
                <div className="kv-label">Scheduled Date</div>
                <div className="kv-value mono">
                  {formatDateUTC(activeSettlement.scheduledDate)}
                </div>
              </div>
            </div>

            <div>
              <div className="kv-label" style={{ marginBottom: 8 }}>
                Status History
              </div>
              <div className="timeline">
                {activeSettlement.history.map((h, i) => (
                  <div className="timeline-item" key={`${h.timestamp}-${i}`}>
                    <span
                      className={`timeline-dot${
                        h.status === "on_hold" ? " err" : ""
                      }`}
                    />
                    <div>
                      <div style={{ fontSize: 13 }}>
                        <strong>{h.actor}</strong>{" "}
                        <StatusBadge status={h.status} dot={false} />
                      </div>
                      <div className="cell-sub">{h.note}</div>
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
