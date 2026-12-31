# Frontend development

The web application lives in `apps/web/` and uses **Next.js 16 App Router**, **React 19**, **TypeScript 5**, **Lucide icons**, and **Recharts**.

It provides both a public product landing page (`/`) and an interactive **Demo Workspace** operations console (`/console/*`) demonstrating AccordRail's intended commercial transaction lifecycle using fictional client-side data.

**Live prototype (Demo Mode):** [https://accordrael.vercel.app/](https://accordrael.vercel.app/)

## Local development

```sh
make frontend-install
make frontend-dev
```

Open `http://localhost:3000` for the landing page or `http://localhost:3000/console` for the interactive console.

No running Go backend, PostgreSQL database, or MinIO instance is required for the prototype. All mutations live in React state for the current browser session and reset on refresh.

## Routes

- `/` — Public product landing page
- `/console` — Operations overview dashboard (metrics, charts, lifecycle distribution, exceptions, upcoming obligations, recent activity)
- `/console/agreements` and `/console/agreements/[id]` — Agreement directory, create-agreement flow, and tabbed detail view (with immutable version history)
- `/console/obligations` and `/console/obligations/[id]` — Obligation workspace with filters and status transitions
- `/console/transactions` and `/console/transactions/[id]` — Transaction list and interactive 6-stage lifecycle visualizer
- `/console/events` — Execution event stream with sanitized JSON payload drawer and simulated replay
- `/console/evidence` — Evidence workspace with verification review drawer and simulated upload metadata flow
- `/console/reconciliation` — Reconciliation runs, matched/unmatched counts, and discrepancy investigation drawer
- `/console/settlement` — Settlement instruction overview with simulated approval/handoff timeline (no fund custody)
- `/console/counterparties` and `/console/counterparties/[id]` — Organization directory and linked activity profile
- `/console/integrations` — Endpoint catalog (`GET /healthz` & `/readyz` marked live; `/api/v1/*` marked planned), webhooks, deliveries, and simulated API key placeholders
- `/console/settings` — Organization, workspace, theme, team, roles matrix, notification, API, and security preferences

## Architecture

- `src/lib/types.ts` — Domain models for agreements, obligations, transactions, events, evidence, reconciliation, settlements, counterparties, integrations, and workspace settings.
- `src/lib/format.ts` — Exact integer minor-unit money formatting/parsing (zero floating-point math) and UTC timestamp formatting.
- `src/lib/repository.ts` — Data-source contract separating UI components from the backing source (demo snapshot today; future Go `/api/v1/*` adapter later).
- `src/lib/demo-data.ts` — Interconnected fictional demonstration dataset including the partial-delivery scenario (10,000 contracted / 9,800 delivered / 9,750 accepted / 10,000 invoiced).
- `src/lib/store.tsx` — Client-side interactive state provider and toast notifications.
- `src/lib/theme.tsx` — Light/dark theme provider persisted in `localStorage`.
- `src/components/ui/` — Shared design-system primitives (`Badge`, `StatusBadge`, `PageHeader`, `MetricCard`, `ProgressBar`, `Tabs`, `Modal`, `Drawer`, `EmptyState`, `CopyButton`, `ToastContainer`).
- `src/components/layout/AppShell.tsx` — Responsive sidebar, topbar, breadcrumbs, workspace switcher, global search (`⌘K` / `Ctrl+K`), notifications, and profile menu.
- `src/components/charts/OverviewCharts.tsx` — Theme-aware Recharts visualizations.

## Simulated vs live capabilities

- **Live in Go API today:** `GET /healthz` and `GET /readyz`.
- **Simulated in this frontend prototype:** All `/console/*` commercial records, agreement creation, obligation updates, event replays, evidence uploads/reviews, reconciliation resolutions, settlement approvals/handoffs, API key placeholders, and settings/RBAC changes.

## Environment variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | No | `http://localhost:8080` | Display origin for future Go API integration (not required for Vercel demo mode) |

## Deploying to Vercel

1. Import `Raizeo/AccordRail` in Vercel.
2. Set **Root Directory** to `apps/web`.
3. Keep the detected **Next.js** framework preset (`npm run build` / default install command).
4. No environment variables or database services are required to run the standalone demo prototype.

## Verification

```sh
make frontend-check         # ESLint, TypeScript typecheck, Next.js production build
make frontend-format-check  # Prettier check
```

## Updating screenshots

Genuine screenshots displayed in the root `README.md` live under `docs/assets/screenshots/`:

- `landing-page.png` — `/` (`1440×1000`, light mode)
- `dashboard.png` — `/console` (`1440×1000`, light mode)
- `dashboard-dark.png` — `/console` (`1440×1000`, dark mode)
- `transaction-detail.png` — `/console/transactions/txn_001` (`1440×1000`, light mode)
- `reconciliation.png` — `/console/reconciliation` (`1440×1000`, light mode)
- `mobile-dashboard.png` — `/console` (`390×844`, mobile viewport)

When the interface changes materially, re-capture directly from the live Vercel deployment (after fonts and Recharts SVGs finish rendering) using headless Chromium/Playwright or browser screenshot tooling. Keep images crisp and reasonably sized, avoid dev overlays or credentials, and update alt text if views change.
