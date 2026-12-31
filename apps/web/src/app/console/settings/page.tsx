"use client";

import { Plus, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { Badge, Modal, PageHeader, StatusBadge, Tabs } from "@/components/ui";
import { formatDateTimeUTC } from "@/lib/format";
import { useDemoStore } from "@/lib/store";
import { useTheme } from "@/lib/theme";
import type { CurrencyCode } from "@/lib/types";

function Toggle({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="switch"
      onClick={onChange}
    >
      <span className="switch-knob" />
    </button>
  );
}

const ROLE_PERMISSIONS = [
  {
    role: "Owner",
    agreements: "Full",
    evidence: "Review",
    reconciliation: "Resolve",
    settlement: "Approve",
    settings: "Full",
  },
  {
    role: "Finance",
    agreements: "Read",
    evidence: "Read",
    reconciliation: "Resolve",
    settlement: "Approve",
    settings: "Read",
  },
  {
    role: "Operations",
    agreements: "Edit",
    evidence: "Review",
    reconciliation: "Investigate",
    settlement: "Read",
    settings: "Read",
  },
  {
    role: "Developer",
    agreements: "Read",
    evidence: "API",
    reconciliation: "Read",
    settlement: "Read",
    settings: "API Keys",
  },
  {
    role: "Viewer",
    agreements: "Read",
    evidence: "Read",
    reconciliation: "Read",
    settlement: "Read",
    settings: "None",
  },
];

export default function SettingsPage() {
  const { data, updateSettings, inviteTeamMember } = useDemoStore();
  const { theme, setTheme } = useTheme();
  const [tab, setTab] = useState("org");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    name: "",
    email: "",
    role: "Operations" as "Operations" | "Finance" | "Developer" | "Viewer",
  });

  const s = data.settings;

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteForm.name.trim() || !inviteForm.email.trim()) return;
    inviteTeamMember(inviteForm.name, inviteForm.email, inviteForm.role);
    setInviteForm({ name: "", email: "", role: "Operations" });
    setInviteOpen(false);
  };

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="Workspace profile, team roles, notifications, API configuration, and security controls."
      />

      <div className="notice-banner warn">
        <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Demo configuration:</strong> Real authentication, RBAC
          enforcement, and server-side persistence are not yet implemented.
          Changes here update local browser state only.
        </div>
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          { key: "org", label: "Organization" },
          { key: "workspace", label: "Workspace" },
          { key: "team", label: "Team Members", count: data.team.length },
          { key: "roles", label: "Roles & Permissions" },
          { key: "notifications", label: "Notifications" },
          { key: "api", label: "API Config" },
          { key: "security", label: "Security" },
        ]}
      />

      {tab === "org" && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Organization Profile</h2>
          </div>
          <div className="card-body">
            <div className="form-grid" style={{ maxWidth: 680 }}>
              <div className="field">
                <label htmlFor="org-name">Display name</label>
                <input
                  id="org-name"
                  className="input"
                  value={s.organizationName}
                  onChange={(e) =>
                    updateSettings({ organizationName: e.target.value })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="org-ref">Organization reference</label>
                <input
                  id="org-ref"
                  className="input mono"
                  readOnly
                  value={s.organizationRef}
                />
              </div>
              <div className="field full">
                <label htmlFor="org-legal">Legal entity note</label>
                <input
                  id="org-legal"
                  className="input"
                  readOnly
                  value={s.legalEntityPlaceholder}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "workspace" && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Workspace Preferences</h2>
          </div>
          <div className="card-body" style={{ maxWidth: 640 }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="ws-currency">Default currency</label>
                <select
                  id="ws-currency"
                  className="select"
                  value={s.defaultCurrency}
                  onChange={(e) =>
                    updateSettings({
                      defaultCurrency: e.target.value as CurrencyCode,
                    })
                  }
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="INR">INR</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="ws-theme">Interface theme</label>
                <select
                  id="ws-theme"
                  className="select"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as "light" | "dark")}
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="ws-tz">Timestamp display</label>
                <input
                  id="ws-tz"
                  className="input mono"
                  readOnly
                  value="UTC (invariant)"
                />
              </div>
              <div className="field">
                <label htmlFor="ws-ret">Audit retention (days)</label>
                <input
                  id="ws-ret"
                  type="number"
                  min={30}
                  className="input mono"
                  value={s.retentionDays}
                  onChange={(e) =>
                    updateSettings({
                      retentionDays: Number(e.target.value) || 365,
                    })
                  }
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "team" && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              Team Members (Demo Persona Directory)
            </h2>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => setInviteOpen(true)}
            >
              <Plus size={13} /> Invite Member (Simulated)
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Last Active</th>
                </tr>
              </thead>
              <tbody>
                {data.team.map((m) => (
                  <tr key={m.id}>
                    <td className="cell-primary">{m.name}</td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {m.email}
                    </td>
                    <td>
                      <Badge tone="accent">{m.role}</Badge>
                    </td>
                    <td>
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {formatDateTimeUTC(m.lastActiveAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "roles" && (
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Planned Roles & Permissions Matrix</h2>
              <p className="card-description">
                Target authorization model per ADR 0006 (not yet enforced
                server-side)
              </p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Agreements</th>
                  <th>Evidence</th>
                  <th>Reconciliation</th>
                  <th>Settlement</th>
                  <th>Settings</th>
                </tr>
              </thead>
              <tbody>
                {ROLE_PERMISSIONS.map((r) => (
                  <tr key={r.role}>
                    <td className="cell-primary">{r.role}</td>
                    <td>{r.agreements}</td>
                    <td>{r.evidence}</td>
                    <td>{r.reconciliation}</td>
                    <td>{r.settlement}</td>
                    <td>{r.settings}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "notifications" && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Notification Preferences</h2>
          </div>
          <div className="card-body">
            <div className="toggle-row">
              <div>
                <div className="cell-primary">Reconciliation discrepancies</div>
                <div className="cell-sub">
                  Alert when an invoice or quantity mismatch blocks settlement.
                </div>
              </div>
              <Toggle
                checked={s.notifyOnDiscrepancy}
                label="Toggle discrepancy notifications"
                onChange={() =>
                  updateSettings({
                    notifyOnDiscrepancy: !s.notifyOnDiscrepancy,
                  })
                }
              />
            </div>
            <div className="toggle-row">
              <div>
                <div className="cell-primary">Evidence rejections</div>
                <div className="cell-sub">
                  Notify submitters when submitted documents fail verification.
                </div>
              </div>
              <Toggle
                checked={s.notifyOnEvidenceRejection}
                label="Toggle evidence rejection notifications"
                onChange={() =>
                  updateSettings({
                    notifyOnEvidenceRejection: !s.notifyOnEvidenceRejection,
                  })
                }
              />
            </div>
            <div className="toggle-row">
              <div>
                <div className="cell-primary">Event delivery failures</div>
                <div className="cell-sub">
                  Escalate webhooks or outbox events exhausting retries.
                </div>
              </div>
              <Toggle
                checked={s.notifyOnEventFailure}
                label="Toggle event failure notifications"
                onChange={() =>
                  updateSettings({
                    notifyOnEventFailure: !s.notifyOnEventFailure,
                  })
                }
              />
            </div>
            <div className="toggle-row">
              <div>
                <div className="cell-primary">Daily operational digest</div>
                <div className="cell-sub">
                  Summary of upcoming obligations and pending approvals.
                </div>
              </div>
              <Toggle
                checked={s.dailyDigestEnabled}
                label="Toggle daily digest"
                onChange={() =>
                  updateSettings({ dailyDigestEnabled: !s.dailyDigestEnabled })
                }
              />
            </div>
          </div>
        </div>
      )}

      {tab === "api" && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">API Configuration</h2>
          </div>
          <div className="card-body" style={{ maxWidth: 640 }}>
            <div className="field">
              <label htmlFor="api-base">
                Configured API origin (`NEXT_PUBLIC_API_BASE_URL`)
              </label>
              <input
                id="api-base"
                className="input mono"
                readOnly
                value={s.apiBaseUrl}
              />
              <span className="cell-sub">
                The standalone Vercel prototype operates entirely from
                client-side demo data without requiring this endpoint to be
                reachable.
              </span>
            </div>
          </div>
        </div>
      )}

      {tab === "security" && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              Security Controls (Planned Enforcement)
            </h2>
          </div>
          <div className="card-body">
            <div className="toggle-row">
              <div>
                <div className="cell-primary">
                  Require dual approval for settlement handoff
                </div>
                <div className="cell-sub">
                  Enforce two distinct approvers before releasing external
                  instructions.
                </div>
              </div>
              <Toggle
                checked={s.requireDualApprovalForSettlement}
                label="Toggle dual approval"
                onChange={() =>
                  updateSettings({
                    requireDualApprovalForSettlement:
                      !s.requireDualApprovalForSettlement,
                  })
                }
              />
            </div>
            <div className="toggle-row">
              <div>
                <div className="cell-primary">
                  Strict server-side organization isolation
                </div>
                <div className="cell-sub">
                  Never trust client-supplied organization IDs without
                  membership verification.
                </div>
              </div>
              <Toggle
                checked={s.strictTenantHeaderCheck}
                label="Toggle strict tenant isolation"
                onChange={() =>
                  updateSettings({
                    strictTenantHeaderCheck: !s.strictTenantHeaderCheck,
                  })
                }
              />
            </div>
          </div>
        </div>
      )}

      <Modal
        open={inviteOpen}
        title="Invite Team Member (Simulated)"
        subtitle="Adds a demo team entry locally; no invitation email is sent."
        onClose={() => setInviteOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn"
              onClick={() => setInviteOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="invite-form"
              className="btn btn-primary"
            >
              Add Demo Member
            </button>
          </>
        }
      >
        <form id="invite-form" onSubmit={handleInvite} className="form-grid">
          <div className="field full">
            <label htmlFor="inv-name">Full name</label>
            <input
              id="inv-name"
              required
              className="input"
              value={inviteForm.name}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, name: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="inv-email">Work email</label>
            <input
              id="inv-email"
              required
              type="email"
              className="input"
              placeholder="name@company.example"
              value={inviteForm.email}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, email: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="inv-role">Role</label>
            <select
              id="inv-role"
              className="select"
              value={inviteForm.role}
              onChange={(e) =>
                setInviteForm({
                  ...inviteForm,
                  role: e.target.value as
                    "Operations" | "Finance" | "Developer" | "Viewer",
                })
              }
            >
              <option value="Operations">Operations</option>
              <option value="Finance">Finance</option>
              <option value="Developer">Developer</option>
              <option value="Viewer">Viewer</option>
            </select>
          </div>
        </form>
      </Modal>
    </>
  );
}
