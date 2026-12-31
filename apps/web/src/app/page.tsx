"use client";

import {
  ArrowRight,
  Building2,
  Code2,
  FileCheck2,
  GitBranch,
  Landmark,
  Moon,
  Scale,
  ShieldCheck,
  Sun,
} from "lucide-react";
import Link from "next/link";
import { Badge, BrandMark, CopyButton } from "@/components/ui";
import { useTheme } from "@/lib/theme";
import "./console/console.css";
import "./landing.css";

const LIFECYCLE = [
  {
    num: "01",
    title: "Agreements",
    desc: "Structured, versioned commercial terms pinned per transaction.",
  },
  {
    num: "02",
    title: "Obligations",
    desc: "Responsible orgs, quantities, deadlines, and acceptance rules.",
  },
  {
    num: "03",
    title: "Execution",
    desc: "Operational milestones tracked across partial or phased fulfilment.",
  },
  {
    num: "04",
    title: "Events",
    desc: "Idempotent ERP, WMS, and logistics events with retry history.",
  },
  {
    num: "05",
    title: "Evidence",
    desc: "BOLs, GRNs, QA reports, and invoices with provenance and review.",
  },
  {
    num: "06",
    title: "Reconciliation",
    desc: "Deterministic exact-decimal checks surfacing explicit discrepancies.",
  },
  {
    num: "07",
    title: "Settlement",
    desc: "Approved, idempotent handoff instructions — no fund custody.",
  },
];

const CAPABILITIES = [
  {
    icon: <GitBranch size={18} color="var(--accent-ink)" />,
    title: "Immutable Agreement Versioning",
    desc: "Amendments create new versions without rewriting the historical commercial terms governing active transactions.",
  },
  {
    icon: <ShieldCheck size={18} color="var(--accent-ink)" />,
    title: "Organization Isolation",
    desc: "Strict tenant boundaries across buyers, suppliers, and logistics counterparties — explicit scoping on every record.",
  },
  {
    icon: <Scale size={18} color="var(--accent-ink)" />,
    title: "Deterministic Reconciliation",
    desc: "Compares contracted, delivered, accepted, and invoiced amounts using integer minor units — zero floating-point drift.",
  },
  {
    icon: <FileCheck2 size={18} color="var(--accent-ink)" />,
    title: "Evidence-Backed Accountability",
    desc: "Links uploaded documents and ERP receipts to obligations with cryptographic hashes and attributable review trails.",
  },
  {
    icon: <Building2 size={18} color="var(--accent-ink)" />,
    title: "Complements Existing Systems",
    desc: "Designed to sit beside SAP, NetSuite, Dynamics, WMS, and treasury tools rather than replacing your ERP or bank.",
  },
  {
    icon: <Landmark size={18} color="var(--accent-ink)" />,
    title: "Safe Settlement Handoff",
    desc: "Separates reconciliation approval from external payment confirmation with idempotency keys on every instruction.",
  },
];

const SAMPLE_CURL = `curl -X POST https://api.accordrail.example/api/v1/reconciliation-runs \\
  -H "Authorization: Bearer <token>" \\
  -H "Content-Type: application/json" \\
  -d '{
    "transaction_id": "txn_001",
    "rule_set_version": "qty_price_v1.2"
  }'`;

const SAMPLE_JSON = `{
  "run_reference": "REC-RUN-2026-089",
  "outcome": "discrepancy_detected",
  "quantities": {
    "contracted": 10000,
    "delivered": 9800,
    "accepted": 9750,
    "invoiced": 10000
  },
  "variance_minor_units": 1062500,
  "currency": "USD",
  "settlement_status": "on_hold"
}`;

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="landing-shell">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <Link href="/">
            <BrandMark />
          </Link>
          <nav className="landing-links" aria-label="Landing navigation">
            <a href="#lifecycle">Lifecycle</a>
            <a href="#capabilities">Capabilities</a>
            <a href="#api">API-First</a>
            <a href="#architecture">Stack</a>
          </nav>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <Link href="/console" className="btn btn-primary btn-sm">
              Open Demo Console <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-container">
            <div className="landing-eyebrow">
              Commercial Transaction Infrastructure · Apache-2.0
            </div>
            <h1>From signed agreement to auditable settlement handoff.</h1>
            <p className="landing-lead">
              Commercial transactions span disconnected ERPs, emails, delivery
              receipts, and invoices. AccordRail provides an API-first execution
              layer that keeps agreements, obligations, evidence,
              reconciliation, and settlement approvals traceable across
              independent organizations.
            </p>
            <div className="landing-cta-row">
              <Link href="/console" className="btn btn-primary">
                Launch Interactive Console <ArrowRight size={15} />
              </Link>
              <Link href="/console/transactions/txn_001" className="btn">
                Inspect Partial Delivery Example
              </Link>
              <a
                href="https://github.com/Raizeo/AccordRail"
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost"
              >
                GitHub Repository
              </a>
            </div>
            <p className="landing-honest-note">
              <strong>Honest status:</strong> The repository is currently at
              Phase 1 (Go health/readiness API, PostgreSQL migration runner, and
              worker shell). The interactive console demonstrates the planned
              product vision using fictional client-side demo data.
            </p>
          </div>
        </section>

        <section id="lifecycle" className="landing-section">
          <div className="landing-container">
            <p className="landing-section-label">Transaction Lifecycle</p>
            <h2>One traceable thread across seven operational stages</h2>
            <p className="landing-section-sub">
              Every commercial outcome answers: what was agreed, what was
              expected, what actually happened, what evidence supports it, what
              remains unresolved, and what is approved to happen next.
            </p>
            <div className="landing-lifecycle-grid">
              {LIFECYCLE.map((stage) => (
                <div key={stage.num} className="landing-stage-card">
                  <span className="landing-stage-num">{stage.num}</span>
                  <h3>{stage.title}</h3>
                  <p>{stage.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="capabilities" className="landing-section">
          <div className="landing-container">
            <p className="landing-section-label">Target Capabilities</p>
            <h2>Built for correctness, not silent reconciliation</h2>
            <p className="landing-section-sub">
              Core architectural invariants guide every module in AccordRail’s
              roadmap.
            </p>
            <div className="landing-feature-grid">
              {CAPABILITIES.map((cap) => (
                <div key={cap.title} className="landing-feature-card">
                  {cap.icon}
                  <h3>{cap.title}</h3>
                  <p>{cap.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="api" className="landing-section">
          <div className="landing-container">
            <p className="landing-section-label">API-First Integration</p>
            <h2>Designed to integrate with existing business systems</h2>
            <div className="landing-api-grid">
              <div>
                <p className="landing-section-sub" style={{ marginTop: 0 }}>
                  External ERP, logistics, and accounting systems interact via
                  versioned REST contracts, idempotency keys, and signed
                  webhooks. Only <code className="mono">/healthz</code> and{" "}
                  <code className="mono">/readyz</code> are implemented in Go
                  today; the example below illustrates the planned{" "}
                  <code className="mono">/api/v1</code> reconciliation contract.
                </p>
                <div
                  style={{
                    marginTop: 18,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <Badge tone="ok">GET /healthz (Live)</Badge>
                    <Badge tone="ok">GET /readyz (Live)</Badge>
                    <Badge tone="neutral">
                      POST /api/v1/reconciliation-runs (Planned)
                    </Badge>
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <Link href="/console/integrations" className="btn btn-sm">
                      <Code2 size={14} /> Explore API Catalog Prototype
                    </Link>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header" style={{ padding: "10px 14px" }}>
                  <span
                    className="mono"
                    style={{ fontSize: 11.5, color: "var(--text-muted)" }}
                  >
                    PLANNED CONTRACT EXAMPLE · EXACT MINOR UNITS
                  </span>
                  <CopyButton value={SAMPLE_CURL} label="Copy cURL" />
                </div>
                <div
                  className="card-body"
                  style={{ display: "flex", flexDirection: "column", gap: 12 }}
                >
                  <pre className="code-block">{SAMPLE_CURL}</pre>
                  <pre className="code-block">{SAMPLE_JSON}</pre>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="architecture"
          className="landing-section"
          style={{ borderBottom: "none" }}
        >
          <div className="landing-container">
            <p className="landing-section-label">Engineering Foundation</p>
            <h2>Modular monolith — deliberately simple infrastructure</h2>
            <p className="landing-section-sub">
              One Go module, separate API and worker executables, PostgreSQL,
              S3-compatible evidence storage, and this Next.js frontend. No
              unnecessary brokers or Kubernetes before requirements justify
              them.
            </p>
            <div className="landing-stack-grid">
              <div className="landing-stack-card">
                <div
                  className="mono"
                  style={{ fontSize: 11, color: "var(--accent-ink)" }}
                >
                  BACKEND
                </div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>
                  Go 1.26 + pgx/v5
                </div>
                <div
                  style={{
                    fontSize: 12.5,
                    color: "var(--text-secondary)",
                    marginTop: 4,
                  }}
                >
                  API, worker, and embedded SQL migration CLI
                </div>
              </div>
              <div className="landing-stack-card">
                <div
                  className="mono"
                  style={{ fontSize: 11, color: "var(--accent-ink)" }}
                >
                  DATA
                </div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>
                  PostgreSQL 17
                </div>
                <div
                  style={{
                    fontSize: 12.5,
                    color: "var(--text-secondary)",
                    marginTop: 4,
                  }}
                >
                  Transactional invariants, history, and planned outbox
                </div>
              </div>
              <div className="landing-stack-card">
                <div
                  className="mono"
                  style={{ fontSize: 11, color: "var(--accent-ink)" }}
                >
                  STORAGE
                </div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>
                  S3 / MinIO (Planned)
                </div>
                <div
                  style={{
                    fontSize: 12.5,
                    color: "var(--text-secondary)",
                    marginTop: 4,
                  }}
                >
                  Controlled document storage with authorization checks
                </div>
              </div>
              <div className="landing-stack-card">
                <div
                  className="mono"
                  style={{ fontSize: 11, color: "var(--accent-ink)" }}
                >
                  CONSOLE
                </div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>
                  Next.js 16 + TypeScript
                </div>
                <div
                  style={{
                    fontSize: 12.5,
                    color: "var(--text-secondary)",
                    marginTop: 4,
                  }}
                >
                  App Router prototype ready for standalone Vercel deployment
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <span>
            AccordRail — Open-source under Apache License 2.0. Demo workspace
            uses fictional data only.
          </span>
          <div style={{ display: "flex", gap: 16 }}>
            <Link href="/console">Demo Console</Link>
            <a
              href="https://github.com/Raizeo/AccordRail"
              target="_blank"
              rel="noreferrer"
            >
              GitHub
            </a>
            <a
              href="https://github.com/Raizeo/AccordRail/blob/main/LICENSE"
              target="_blank"
              rel="noreferrer"
            >
              License
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
