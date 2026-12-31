"use client";

import { FileUp, Search, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Badge,
  Drawer,
  EmptyState,
  Modal,
  PageHeader,
  StatusBadge,
} from "@/components/ui";
import {
  formatBytes,
  formatDateTimeUTC,
  formatStatusLabel,
} from "@/lib/format";
import { useDemoStore } from "@/lib/store";
import type { EvidenceRecord, EvidenceType } from "@/lib/types";

export default function EvidencePage() {
  const { data, getCounterpartyName, reviewEvidence, simulateEvidenceUpload } =
    useDemoStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selected, setSelected] = useState<EvidenceRecord | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    title: "",
    type: "delivery_receipt" as EvidenceType,
    transactionId: data.transactions[0]?.id ?? "",
    obligationId: "",
    fileName: "sample-delivery-receipt.pdf",
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.evidence.filter((ev) => {
      if (statusFilter !== "all" && ev.verificationStatus !== statusFilter)
        return false;
      if (typeFilter !== "all" && ev.type !== typeFilter) return false;
      if (!q) return true;
      return `${ev.reference} ${ev.title} ${ev.fileName} ${ev.submittedBy}`
        .toLowerCase()
        .includes(q);
    });
  }, [data.evidence, query, statusFilter, typeFilter]);

  const activeRecord = selected
    ? (data.evidence.find((e) => e.id === selected.id) ?? selected)
    : null;

  const handleSimulatedUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadForm.title.trim() || !uploadForm.fileName.trim()) return;
    simulateEvidenceUpload({
      title: uploadForm.title,
      type: uploadForm.type,
      transactionId: uploadForm.transactionId,
      obligationId: uploadForm.obligationId || undefined,
      fileName: uploadForm.fileName,
      sizeBytes: 245760,
    });
    setUploadForm({
      ...uploadForm,
      title: "",
      obligationId: "",
    });
    setUploadOpen(false);
  };

  return (
    <>
      <PageHeader
        title="Evidence"
        subtitle="Supporting delivery receipts, QA reports, quality certificates, and invoices with provenance and review status."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setUploadOpen(true)}
          >
            <FileUp size={15} /> Simulate Upload
          </button>
        }
      />

      <div className="notice-banner warn">
        <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Simulated storage:</strong> Object storage upload (MinIO / S3)
          is not yet connected to the Go API. Uploading here records fictional
          metadata locally in browser state only — no file leaves your device.
        </div>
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
                  placeholder="Search reference, title, filename..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <select
                className="select"
                aria-label="Filter by verification status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
              </select>
              <select
                className="select"
                aria-label="Filter by document type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All types</option>
                <option value="bill_of_lading">Bill of Lading</option>
                <option value="delivery_receipt">Delivery Receipt</option>
                <option value="inspection_report">Inspection Report</option>
                <option value="quality_certificate">Quality Certificate</option>
                <option value="invoice">Invoice</option>
                <option value="acceptance_confirmation">
                  Acceptance Confirmation
                </option>
              </select>
            </div>
            <Badge tone="neutral">{filtered.length} records</Badge>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No evidence records found"
            description="Adjust filters or simulate adding a supporting document."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Title / File</th>
                  <th>Type</th>
                  <th>Transaction</th>
                  <th>Source</th>
                  <th>Status</th>
                  <th>Size</th>
                  <th>Uploaded</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((ev) => {
                  const txn = data.transactions.find(
                    (t) => t.id === ev.transactionId,
                  );
                  return (
                    <tr
                      key={ev.id}
                      className="clickable"
                      onClick={() => {
                        setSelected(ev);
                        setReviewNote("");
                      }}
                    >
                      <td
                        className="mono"
                        style={{ color: "var(--accent-ink)" }}
                      >
                        {ev.reference}
                        {ev.simulated && (
                          <div style={{ marginTop: 2 }}>
                            <Badge tone="warn">Simulated</Badge>
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="cell-primary">{ev.title}</div>
                        <div className="cell-sub mono">{ev.fileName}</div>
                      </td>
                      <td>{formatStatusLabel(ev.type)}</td>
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
                          ev.transactionId
                        )}
                      </td>
                      <td>{formatStatusLabel(ev.source)}</td>
                      <td>
                        <StatusBadge status={ev.verificationStatus} />
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {formatBytes(ev.sizeBytes)}
                      </td>
                      <td
                        className="mono"
                        style={{ fontSize: 12, whiteSpace: "nowrap" }}
                      >
                        {formatDateTimeUTC(ev.uploadedAt)}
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
        open={Boolean(activeRecord)}
        title={activeRecord?.title ?? ""}
        subtitle={
          activeRecord
            ? `${activeRecord.reference} · ${activeRecord.fileName}`
            : undefined
        }
        onClose={() => setSelected(null)}
        footer={
          activeRecord ? (
            <>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  reviewEvidence(activeRecord.id, "rejected", reviewNote);
                  setReviewNote("");
                }}
              >
                Reject
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  reviewEvidence(activeRecord.id, "verified", reviewNote);
                  setReviewNote("");
                }}
              >
                Mark Verified
              </button>
            </>
          ) : undefined
        }
      >
        {activeRecord && (
          <>
            <div className="kv-grid">
              <div>
                <div className="kv-label">Status</div>
                <div className="kv-value">
                  <StatusBadge status={activeRecord.verificationStatus} />
                </div>
              </div>
              <div>
                <div className="kv-label">Document Type</div>
                <div className="kv-value">
                  {formatStatusLabel(activeRecord.type)}
                </div>
              </div>
              <div>
                <div className="kv-label">Submitted By</div>
                <div className="kv-value">{activeRecord.submittedBy}</div>
                <div className="cell-sub">
                  {getCounterpartyName(activeRecord.submittedByOrgId)}
                </div>
              </div>
              <div>
                <div className="kv-label">File Metadata</div>
                <div className="kv-value mono" style={{ fontSize: 12 }}>
                  {activeRecord.mimeType} ·{" "}
                  {formatBytes(activeRecord.sizeBytes)}
                </div>
                <div className="cell-sub mono">
                  sha256: {activeRecord.sha256Preview}
                </div>
              </div>
            </div>

            <div className="field">
              <label htmlFor="ev-review-note">
                Review note (recorded in demo history)
              </label>
              <textarea
                id="ev-review-note"
                className="textarea"
                placeholder="Document your verification check or rejection reason..."
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
              />
            </div>

            <div>
              <div className="kv-label" style={{ marginBottom: 8 }}>
                Verification History
              </div>
              <div className="timeline">
                {activeRecord.reviewHistory.map((r, i) => (
                  <div className="timeline-item" key={`${r.timestamp}-${i}`}>
                    <span
                      className={`timeline-dot${
                        r.status === "rejected"
                          ? " err"
                          : r.status === "under_review"
                            ? " warn"
                            : ""
                      }`}
                    />
                    <div>
                      <div style={{ fontSize: 13 }}>
                        <strong>{r.actor}</strong>{" "}
                        <StatusBadge status={r.status} dot={false} />
                      </div>
                      <div className="cell-sub">{r.note}</div>
                      <div
                        className="mono"
                        style={{
                          fontSize: 11,
                          color: "var(--text-muted)",
                          marginTop: 2,
                        }}
                      >
                        {formatDateTimeUTC(r.timestamp)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </Drawer>

      <Modal
        open={uploadOpen}
        title="Simulate Evidence Upload"
        subtitle="Creates a local metadata record only — no binary is uploaded to S3/MinIO."
        onClose={() => setUploadOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn"
              onClick={() => setUploadOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="sim-upload-form"
              className="btn btn-primary"
            >
              Record Metadata
            </button>
          </>
        }
      >
        <form
          id="sim-upload-form"
          onSubmit={handleSimulatedUpload}
          className="form-grid"
        >
          <div className="field full">
            <label htmlFor="up-title">Document title</label>
            <input
              id="up-title"
              required
              className="input"
              placeholder="e.g. Updated Firmware v3.4 Attestation"
              value={uploadForm.title}
              onChange={(e) =>
                setUploadForm({ ...uploadForm, title: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="up-type">Evidence type</label>
            <select
              id="up-type"
              className="select"
              value={uploadForm.type}
              onChange={(e) =>
                setUploadForm({
                  ...uploadForm,
                  type: e.target.value as EvidenceType,
                })
              }
            >
              <option value="delivery_receipt">Delivery Receipt</option>
              <option value="bill_of_lading">Bill of Lading</option>
              <option value="inspection_report">Inspection Report</option>
              <option value="quality_certificate">Quality Certificate</option>
              <option value="invoice">Invoice</option>
              <option value="acceptance_confirmation">
                Acceptance Confirmation
              </option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="up-txn">Transaction</label>
            <select
              id="up-txn"
              className="select"
              value={uploadForm.transactionId}
              onChange={(e) =>
                setUploadForm({ ...uploadForm, transactionId: e.target.value })
              }
            >
              {data.transactions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.reference} — {t.title}
                </option>
              ))}
            </select>
          </div>
          <div className="field full">
            <label htmlFor="up-file">Filename (metadata placeholder)</label>
            <input
              id="up-file"
              required
              className="input mono"
              value={uploadForm.fileName}
              onChange={(e) =>
                setUploadForm({ ...uploadForm, fileName: e.target.value })
              }
            />
          </div>
        </form>
      </Modal>
    </>
  );
}
