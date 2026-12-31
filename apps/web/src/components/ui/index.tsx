"use client";

import { Check, Copy, X } from "lucide-react";
import { useEffect, useState } from "react";
import { formatStatusLabel } from "@/lib/format";
import { useDemoStore } from "@/lib/store";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand-mark">
      <span className="brand-glyph" aria-hidden="true">
        A
      </span>
      {!compact && <span>AccordRail</span>}
    </span>
  );
}

export type BadgeTone = "ok" | "warn" | "err" | "info" | "accent" | "neutral";

export function Badge({
  children,
  tone = "neutral",
  dot = false,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
}) {
  const cls = tone === "neutral" ? "badge" : `badge badge-${tone}`;
  return (
    <span className={cls}>
      {dot && <span className="badge-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

const STATUS_TONE_MAP: Record<string, BadgeTone> = {
  active: "ok",
  completed: "ok",
  verified: "ok",
  processed: "ok",
  confirmed: "ok",
  settled: "ok",
  resolved: "ok",
  succeeded: "ok",
  implemented: "ok",
  approved: "ok",
  ready_for_settlement: "accent",
  handed_off: "info",
  in_progress: "info",
  in_fulfilment: "info",
  reconciling: "info",
  submitted: "info",
  under_review: "warn",
  partially_completed: "warn",
  partially_confirmed: "warn",
  pending_approval: "warn",
  pending_review: "warn",
  expiring: "warn",
  retrying: "warn",
  investigating: "warn",
  high: "warn",
  medium: "info",
  low: "neutral",
  proposed: "info",
  pending: "neutral",
  draft: "neutral",
  paused: "neutral",
  planned: "neutral",
  expired: "neutral",
  superseded: "neutral",
  invited: "info",
  blocked: "err",
  exception: "err",
  disputed: "err",
  overdue: "err",
  failed: "err",
  rejected: "err",
  open: "err",
  escalated: "err",
  on_hold: "err",
  critical: "err",
  restricted: "err",
  cancelled: "neutral",
  terminated: "neutral",
};

export function StatusBadge({
  status,
  dot = true,
}: {
  status: string;
  dot?: boolean;
}) {
  const tone = STATUS_TONE_MAP[status] ?? "neutral";
  return (
    <Badge tone={tone} dot={dot}>
      {formatStatusLabel(status)}
    </Badge>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  hintTone,
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  hintTone?: "ok" | "warn" | "err";
  icon?: React.ReactNode;
}) {
  return (
    <div className="metric-card">
      <div className="metric-label">
        <span>{label}</span>
        {icon}
      </div>
      <div className="metric-value">{value}</div>
      {hint && (
        <div className={`metric-hint${hintTone ? ` ${hintTone}` : ""}`}>
          {hint}
        </div>
      )}
    </div>
  );
}

export function ProgressBar({
  percent,
  tone = "accent",
}: {
  percent: number;
  tone?: "accent" | "warn" | "err";
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="progress-wrap">
      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`progress-fill${tone === "accent" ? "" : ` ${tone}`}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      <span
        className="mono"
        style={{ fontSize: 11.5, color: "var(--text-secondary)" }}
      >
        {clamped}%
      </span>
    </div>
  );
}

export function Tabs({
  items,
  active,
  onChange,
}: {
  items: { key: string; label: string; count?: number }[];
  active: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="tabs" role="tablist">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          role="tab"
          aria-selected={active === item.key}
          className={`tab-btn${active === item.key ? " active" : ""}`}
          onClick={() => onChange(item.key)}
        >
          {item.label}
          {typeof item.count === "number" ? ` (${item.count})` : ""}
        </button>
      ))}
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  footer,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{title}</h2>
            {subtitle && (
              <p className="card-description" style={{ marginTop: 4 }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({
  open,
  title,
  subtitle,
  onClose,
  footer,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="drawer-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer">
        <div className="modal-header">
          <div style={{ minWidth: 0 }}>
            <h2 className="modal-title">{title}</h2>
            {subtitle && (
              <p className="card-description" style={{ marginTop: 4 }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close panel"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>
        <div className="modal-body" style={{ flex: 1 }}>
          {children}
        </div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      {icon}
      <h3>{title}</h3>
      <p style={{ margin: 0, maxWidth: "42ch", fontSize: 13 }}>{description}</p>
      {action && <div style={{ marginTop: 10 }}>{action}</div>}
    </div>
  );
}

export function CopyButton({
  value,
  label = "Copy",
}: {
  value: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button type="button" className="btn btn-sm" onClick={handleCopy}>
      {copied ? <Check size={13} /> : <Copy size={13} />}
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}

export function ToastContainer() {
  const { toasts, dismissToast } = useDemoStore();
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.tone}`} role="status">
          <div>
            <div style={{ fontWeight: 600, color: "var(--text)" }}>
              {toast.title}
            </div>
            {toast.description && (
              <div style={{ color: "var(--text-secondary)", marginTop: 2 }}>
                {toast.description}
              </div>
            )}
          </div>
          <button
            type="button"
            className="icon-btn"
            style={{ width: 22, height: 22 }}
            aria-label="Dismiss notification"
            onClick={() => dismissToast(toast.id)}
          >
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  );
}
