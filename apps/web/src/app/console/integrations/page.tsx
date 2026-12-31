"use client";

import { KeyRound, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  Badge,
  CopyButton,
  Modal,
  PageHeader,
  StatusBadge,
  Tabs,
} from "@/components/ui";
import { formatDateTimeUTC } from "@/lib/format";
import { useDemoStore } from "@/lib/store";

const EVENT_TYPES = [
  "agreement.version_published",
  "transaction.created",
  "obligation.partially_completed",
  "shipment.goods_received",
  "evidence.verified",
  "reconciliation.discrepancy_detected",
  "settlement.instruction_confirmed",
];

export default function IntegrationsPage() {
  const { data, createSimulatedApiKey, revokeSimulatedApiKey } = useDemoStore();
  const [tab, setTab] = useState("endpoints");
  const [selectedEpId, setSelectedEpId] = useState(data.apiEndpoints[0].id);
  const [keyModalOpen, setKeyModalOpen] = useState(false);
  const [keyName, setKeyName] = useState("");
  const [keyEnv, setKeyEnv] = useState<"demo" | "sandbox">("sandbox");
  const [keyScopes, setKeyScopes] = useState<string[]>([
    "agreements:read",
    "events:write",
  ]);

  const activeEp =
    data.apiEndpoints.find((ep) => ep.id === selectedEpId) ??
    data.apiEndpoints[0];

  const handleToggleScope = (scope: string) => {
    setKeyScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope],
    );
  };

  const handleCreateKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyName.trim()) return;
    createSimulatedApiKey(
      keyName,
      keyEnv,
      keyScopes.length > 0 ? keyScopes : ["agreements:read"],
    );
    setKeyName("");
    setKeyModalOpen(false);
  };

  return (
    <>
      <PageHeader
        title="Integrations / API"
        subtitle="API-first endpoint catalog, planned webhook contracts, delivery logs, and simulated API key placeholders."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setKeyModalOpen(true)}
          >
            <Plus size={14} /> Create Simulated Key
          </button>
        }
      />

      <div className="notice-banner warn">
        <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Prototype API catalog:</strong> Only{" "}
          <code className="mono">GET /healthz</code> and{" "}
          <code className="mono">GET /readyz</code> are currently implemented in
          the Go API. All <code className="mono">/api/v1/*</code> endpoints and
          API keys shown here are planned/simulated contracts — no real
          credentials are generated or stored.
        </div>
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          {
            key: "endpoints",
            label: "Endpoint Catalog",
            count: data.apiEndpoints.length,
          },
          {
            key: "webhooks",
            label: "Webhooks & Deliveries",
            count: data.webhooks.length,
          },
          {
            key: "keys",
            label: "API Keys (Simulated)",
            count: data.apiKeys.length,
          },
          { key: "auth", label: "Auth & Event Types" },
        ]}
      />

      {tab === "endpoints" && (
        <div className="grid-asymmetric">
          <div className="card">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Method</th>
                    <th>Endpoint</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.apiEndpoints.map((ep) => (
                    <tr
                      key={ep.id}
                      className="clickable"
                      style={{
                        background:
                          ep.id === activeEp.id
                            ? "var(--accent-soft)"
                            : undefined,
                      }}
                      onClick={() => setSelectedEpId(ep.id)}
                    >
                      <td>
                        <Badge tone={ep.method === "GET" ? "info" : "accent"}>
                          {ep.method}
                        </Badge>
                      </td>
                      <td>
                        <div
                          className="mono"
                          style={{ fontSize: 12, fontWeight: 500 }}
                        >
                          {ep.path}
                        </div>
                        <div className="cell-sub">{ep.group}</div>
                      </td>
                      <td>
                        <StatusBadge status={ep.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title mono" style={{ fontSize: 13 }}>
                  {activeEp.method} {activeEp.path}
                </h2>
                <p className="card-description">{activeEp.summary}</p>
              </div>
              <StatusBadge status={activeEp.status} />
            </div>
            <div
              className="card-body"
              style={{ display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div className="kv-grid">
                <div>
                  <div className="kv-label">Authentication</div>
                  <div className="kv-value">{activeEp.auth}</div>
                </div>
                <div>
                  <div className="kv-label">Idempotent</div>
                  <div className="kv-value">
                    {activeEp.idempotent ? "Yes" : "No"}
                  </div>
                </div>
              </div>

              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 6,
                  }}
                >
                  <span className="kv-label" style={{ margin: 0 }}>
                    Sample cURL Request
                  </span>
                  <CopyButton value={activeEp.sampleCurl} label="Copy cURL" />
                </div>
                <pre className="code-block">{activeEp.sampleCurl}</pre>
              </div>

              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 6,
                  }}
                >
                  <span className="kv-label" style={{ margin: 0 }}>
                    Sample JSON Response
                  </span>
                  <CopyButton
                    value={JSON.stringify(activeEp.sampleResponse, null, 2)}
                    label="Copy JSON"
                  />
                </div>
                <pre className="code-block">
                  {JSON.stringify(activeEp.sampleResponse, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "webhooks" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                Configured Webhook Endpoints (Demo)
              </h2>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Endpoint URL</th>
                    <th>Subscribed Events</th>
                    <th>Status</th>
                    <th>Last HTTP</th>
                    <th>Success Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {data.webhooks.map((wh) => (
                    <tr key={wh.id}>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {wh.url}
                      </td>
                      <td>
                        <div
                          style={{ display: "flex", gap: 4, flexWrap: "wrap" }}
                        >
                          {wh.events.map((ev) => (
                            <Badge key={ev} tone="neutral">
                              <span className="mono" style={{ fontSize: 10.5 }}>
                                {ev}
                              </span>
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={wh.status} />
                      </td>
                      <td className="mono">{wh.lastResponseCode}</td>
                      <td className="mono">{wh.successRatePercent}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Recent Delivery Activity</h2>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Event Type</th>
                    <th>Transaction</th>
                    <th>HTTP Status</th>
                    <th>Latency</th>
                    <th>Result</th>
                    <th>Delivered (UTC)</th>
                  </tr>
                </thead>
                <tbody>
                  {data.webhookDeliveries.map((del) => (
                    <tr key={del.id}>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {del.eventType}
                      </td>
                      <td className="mono">{del.transactionRef}</td>
                      <td className="mono">{del.statusCode}</td>
                      <td className="mono">{del.latencyMs} ms</td>
                      <td>
                        <StatusBadge status={del.status} />
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {formatDateTimeUTC(del.deliveredAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "keys" && (
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Simulated API Key Placeholders</h2>
              <p className="card-description">
                Masked display placeholders only — never contains real secrets
                or bearer tokens
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setKeyModalOpen(true)}
            >
              <KeyRound size={13} /> Add placeholder
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Masked Identifier</th>
                  <th>Environment</th>
                  <th>Scopes</th>
                  <th>Created</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.apiKeys.map((k) => (
                  <tr key={k.id}>
                    <td className="cell-primary">{k.name}</td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {k.prefix}
                    </td>
                    <td>
                      <Badge
                        tone={k.environment === "sandbox" ? "info" : "warn"}
                      >
                        {k.environment}
                      </Badge>
                    </td>
                    <td>
                      <div
                        style={{ display: "flex", gap: 4, flexWrap: "wrap" }}
                      >
                        {k.scopes.map((s) => (
                          <Badge key={s} tone="neutral">
                            <span className="mono" style={{ fontSize: 10.5 }}>
                              {s}
                            </span>
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {formatDateTimeUTC(k.createdAt)}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        aria-label={`Revoke ${k.name}`}
                        onClick={() => revokeSimulatedApiKey(k.id)}
                      >
                        <Trash2 size={13} /> Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "auth" && (
        <div className="grid-2">
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Planned Authentication Model</h2>
            </div>
            <div
              className="card-body"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
                fontSize: 13,
              }}
            >
              <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                Per ADR 0006, AccordRail enforces organization isolation
                server-side:
              </p>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: 18,
                  color: "var(--text-secondary)",
                  lineHeight: 1.7,
                }}
              >
                <li>
                  Every API request authenticates an identity or integration
                  client.
                </li>
                <li>
                  Client-supplied organization IDs are never trusted alone;
                  membership and resource participation are checked explicitly.
                </li>
                <li>
                  Write endpoints accept{" "}
                  <code className="mono">Idempotency-Key</code> headers to make
                  retries safe.
                </li>
                <li>
                  Webhook deliveries will include HMAC-SHA256 signatures
                  verified prior to ingestion.
                </li>
              </ul>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Domain Event Types</h2>
            </div>
            <div
              className="card-body"
              style={{ display: "flex", flexWrap: "wrap", gap: 8 }}
            >
              {EVENT_TYPES.map((ev) => (
                <Badge key={ev} tone="accent">
                  <span className="mono" style={{ fontSize: 11.5 }}>
                    {ev}
                  </span>
                </Badge>
              ))}
            </div>
          </div>
        </div>
      )}

      <Modal
        open={keyModalOpen}
        title="Create Simulated API Key Placeholder"
        subtitle="Generates a masked non-functional placeholder strictly for UI demonstration."
        onClose={() => setKeyModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn"
              onClick={() => setKeyModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="sim-key-form"
              className="btn btn-primary"
            >
              Create Placeholder
            </button>
          </>
        }
      >
        <form
          id="sim-key-form"
          onSubmit={handleCreateKey}
          className="form-grid"
        >
          <div className="field full">
            <label htmlFor="key-name">Key label</label>
            <input
              id="key-name"
              required
              className="input"
              placeholder="e.g. Logistics EDI Adapter"
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
            />
          </div>
          <div className="field full">
            <label htmlFor="key-env">Environment indicator</label>
            <select
              id="key-env"
              className="select"
              value={keyEnv}
              onChange={(e) => setKeyEnv(e.target.value as "demo" | "sandbox")}
            >
              <option value="sandbox">sandbox</option>
              <option value="demo">demo</option>
            </select>
          </div>
          <div className="field full">
            <label>Planned scopes</label>
            <div
              style={{
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
                marginTop: 4,
              }}
            >
              {[
                "agreements:read",
                "transactions:read",
                "events:write",
                "evidence:write",
                "reconciliation:read",
              ].map((scope) => (
                <button
                  key={scope}
                  type="button"
                  className={`btn btn-sm${
                    keyScopes.includes(scope) ? " btn-primary" : ""
                  }`}
                  onClick={() => handleToggleScope(scope)}
                >
                  <span className="mono">{scope}</span>
                </button>
              ))}
            </div>
          </div>
        </form>
      </Modal>
    </>
  );
}
