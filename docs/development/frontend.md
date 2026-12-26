# Frontend development

The web application is in `apps/web/`, using Next.js App Router and TypeScript. Install with `make frontend-install`; run with `make frontend-dev`. The browser-visible backend origin is configured with `NEXT_PUBLIC_API_BASE_URL` and defaults to local API service.

The current page is an intentional product shell describing the lifecycle. It contains no invented transaction data. Keep server/client boundaries explicit, avoid storing credentials in browser-accessible configuration, and do not bypass backend authorization. Shared API contracts should be added only when the API surface is designed.

Run `make frontend-check` for linting, type checking, and a production build. Formatting is configured with Prettier; `npm run format:check` checks it.
