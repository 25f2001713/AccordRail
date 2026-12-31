"use client";

import { ArrowUpDown, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Badge,
  EmptyState,
  Modal,
  PageHeader,
  StatusBadge,
} from "@/components/ui";
import { formatDateUTC, formatMoney, parseMoneyInput } from "@/lib/format";
import { useDemoStore } from "@/lib/store";
import type { AgreementStatus, CurrencyCode } from "@/lib/types";

type SortKey = "reference" | "value" | "expiryDate";
const PAGE_SIZE = 6;

export default function AgreementsPage() {
  const router = useRouter();
  const { data, getCounterpartyName, createAgreement } = useDemoStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("expiryDate");
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    reference: "AGR-2027-0018",
    title: "",
    counterpartyId: data.counterparties[0]?.id ?? "",
    category: "Direct Materials",
    effectiveDate: "2027-01-15",
    expiryDate: "2027-12-31",
    sku: "",
    itemDescription: "",
    quantity: "1000",
    unit: "units",
    unitPrice: "25.00",
    currency: "USD" as CurrencyCode,
    paymentTerms: "Net 30 from verified acceptance",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.agreements
      .filter((a) => {
        if (
          statusFilter !== "all" &&
          a.status !== (statusFilter as AgreementStatus)
        ) {
          return false;
        }
        if (!q) return true;
        return `${a.reference} ${a.title} ${getCounterpartyName(a.counterpartyId)} ${a.category}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortKey === "reference")
          cmp = a.reference.localeCompare(b.reference);
        else if (sortKey === "value")
          cmp = a.value.minorUnits - b.value.minorUnits;
        else cmp = a.expiryDate.localeCompare(b.expiryDate);
        return sortAsc ? cmp : -cmp;
      });
  }, [
    data.agreements,
    query,
    statusFilter,
    sortKey,
    sortAsc,
    getCounterpartyName,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((p) => !p);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.reference.trim()) nextErrors.reference = "Reference is required.";
    if (!form.title.trim()) nextErrors.title = "Agreement title is required.";
    if (!form.sku.trim()) nextErrors.sku = "SKU or item code is required.";
    if (!form.itemDescription.trim())
      nextErrors.itemDescription = "Description is required.";
    const qty = Number(form.quantity);
    if (!Number.isInteger(qty) || qty <= 0)
      nextErrors.quantity = "Quantity must be a positive integer.";
    const parsedPrice = parseMoneyInput(form.unitPrice, form.currency);
    if (!parsedPrice || parsedPrice.minorUnits <= 0)
      nextErrors.unitPrice =
        "Enter a valid decimal price (up to 2 decimal places).";
    if (form.expiryDate < form.effectiveDate)
      nextErrors.expiryDate = "Expiry date must be on or after effective date.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !parsedPrice) return;

    const created = createAgreement({
      reference: form.reference,
      title: form.title,
      counterpartyId: form.counterpartyId,
      category: form.category,
      effectiveDate: form.effectiveDate,
      expiryDate: form.expiryDate,
      sku: form.sku,
      itemDescription: form.itemDescription,
      quantity: qty,
      unit: form.unit,
      unitPriceMinor: parsedPrice.minorUnits,
      currency: form.currency,
      paymentTerms: form.paymentTerms,
    });
    setModalOpen(false);
    router.push(`/console/agreements/${created.id}`);
  };

  return (
    <>
      <PageHeader
        title="Agreements"
        subtitle="Versioned commercial agreements and master terms governing downstream obligations and transactions."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setModalOpen(true)}
          >
            <Plus size={15} /> Create Agreement
          </button>
        }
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
                  placeholder="Search reference, title, counterparty..."
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <select
                className="select"
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="proposed">Proposed</option>
                <option value="draft">Draft</option>
                <option value="expiring">Expiring</option>
                <option value="expired">Expired</option>
              </select>
            </div>
            <Badge tone="neutral">{filtered.length} agreements</Badge>
          </div>
        </div>

        {pageRows.length === 0 ? (
          <EmptyState
            title="No agreements match these filters"
            description="Try clearing your search query or creating a new draft agreement."
            action={
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setQuery("");
                  setStatusFilter("all");
                }}
              >
                Clear filters
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>
                    <button
                      type="button"
                      className="sort-btn"
                      onClick={() => toggleSort("reference")}
                    >
                      Reference <ArrowUpDown size={11} />
                    </button>
                  </th>
                  <th>Counterparty</th>
                  <th>Status</th>
                  <th>Effective / Expiry</th>
                  <th>
                    <button
                      type="button"
                      className="sort-btn"
                      onClick={() => toggleSort("value")}
                    >
                      Value <ArrowUpDown size={11} />
                    </button>
                  </th>
                  <th>Version</th>
                  <th>Obligations</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((agr) => {
                  const oblCount = data.obligations.filter(
                    (o) => o.agreementId === agr.id,
                  ).length;
                  return (
                    <tr
                      key={agr.id}
                      className="clickable"
                      onClick={() =>
                        router.push(`/console/agreements/${agr.id}`)
                      }
                    >
                      <td>
                        <Link
                          href={`/console/agreements/${agr.id}`}
                          className="ref-link"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {agr.reference}
                        </Link>
                        <div className="cell-sub">{agr.title}</div>
                      </td>
                      <td>
                        <div className="cell-primary">
                          {getCounterpartyName(agr.counterpartyId)}
                        </div>
                        <div className="cell-sub">{agr.category}</div>
                      </td>
                      <td>
                        <StatusBadge status={agr.status} />
                      </td>
                      <td
                        className="mono"
                        style={{ fontSize: 12, whiteSpace: "nowrap" }}
                      >
                        {formatDateUTC(agr.effectiveDate)} →{" "}
                        {formatDateUTC(agr.expiryDate)}
                      </td>
                      <td className="mono" style={{ whiteSpace: "nowrap" }}>
                        {formatMoney(agr.value)}
                      </td>
                      <td>
                        <Badge tone="accent">v{agr.currentVersion}</Badge>
                      </td>
                      <td className="mono">{oblCount}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="table-footer">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              className="btn btn-sm"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title="Create Draft Agreement"
        subtitle="Creates a versioned agreement locally in demo state. Does not persist to PostgreSQL."
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-agreement-form"
              className="btn btn-primary"
            >
              Create Agreement
            </button>
          </>
        }
      >
        <form
          id="create-agreement-form"
          onSubmit={handleSubmit}
          className="form-grid"
        >
          <div className="field">
            <label htmlFor="agr-ref">Agreement reference</label>
            <input
              id="agr-ref"
              className="input mono"
              value={form.reference}
              onChange={(e) => setForm({ ...form, reference: e.target.value })}
            />
            {errors.reference && (
              <span className="field-error">{errors.reference}</span>
            )}
          </div>
          <div className="field">
            <label htmlFor="agr-category">Category</label>
            <select
              id="agr-category"
              className="select"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option>Direct Materials</option>
              <option>Logistics</option>
              <option>Packaging</option>
              <option>Electronics</option>
              <option>Distribution</option>
            </select>
          </div>
          <div className="field full">
            <label htmlFor="agr-title">Title</label>
            <input
              id="agr-title"
              className="input"
              placeholder="e.g. Precision Valve Assemblies — FY27"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            {errors.title && (
              <span className="field-error">{errors.title}</span>
            )}
          </div>
          <div className="field">
            <label htmlFor="agr-cp">Counterparty</label>
            <select
              id="agr-cp"
              className="select"
              value={form.counterpartyId}
              onChange={(e) =>
                setForm({ ...form, counterpartyId: e.target.value })
              }
            >
              {data.counterparties.map((cp) => (
                <option key={cp.id} value={cp.id}>
                  {cp.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="agr-currency">Currency</label>
            <select
              id="agr-currency"
              className="select"
              value={form.currency}
              onChange={(e) =>
                setForm({ ...form, currency: e.target.value as CurrencyCode })
              }
            >
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
              <option value="INR">INR</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="agr-eff">Effective date</label>
            <input
              id="agr-eff"
              type="date"
              className="input"
              value={form.effectiveDate}
              onChange={(e) =>
                setForm({ ...form, effectiveDate: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="agr-exp">Expiry date</label>
            <input
              id="agr-exp"
              type="date"
              className="input"
              value={form.expiryDate}
              onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
            />
            {errors.expiryDate && (
              <span className="field-error">{errors.expiryDate}</span>
            )}
          </div>
          <div className="field">
            <label htmlFor="agr-sku">Line item SKU</label>
            <input
              id="agr-sku"
              className="input mono"
              placeholder="VLV-2027-A"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
            />
            {errors.sku && <span className="field-error">{errors.sku}</span>}
          </div>
          <div className="field">
            <label htmlFor="agr-desc">Item description</label>
            <input
              id="agr-desc"
              className="input"
              placeholder="Stainless control valve"
              value={form.itemDescription}
              onChange={(e) =>
                setForm({ ...form, itemDescription: e.target.value })
              }
            />
            {errors.itemDescription && (
              <span className="field-error">{errors.itemDescription}</span>
            )}
          </div>
          <div className="field">
            <label htmlFor="agr-qty">Quantity</label>
            <input
              id="agr-qty"
              type="number"
              min={1}
              className="input mono"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            />
            {errors.quantity && (
              <span className="field-error">{errors.quantity}</span>
            )}
          </div>
          <div className="field">
            <label htmlFor="agr-price">Unit price (exact decimal)</label>
            <input
              id="agr-price"
              className="input mono"
              value={form.unitPrice}
              onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
            />
            {errors.unitPrice && (
              <span className="field-error">{errors.unitPrice}</span>
            )}
          </div>
          <div className="field full">
            <label htmlFor="agr-terms">Payment terms</label>
            <input
              id="agr-terms"
              className="input"
              value={form.paymentTerms}
              onChange={(e) =>
                setForm({ ...form, paymentTerms: e.target.value })
              }
            />
          </div>
        </form>
      </Modal>
    </>
  );
}
