# Admin Portal

Web admin portal for VICOBA Kidigitali operations and the Remori Technologies website. See `../ADMIN_PORTAL_PRD.md` for the full product requirements.

## Status

Phase 0/1 foundation:

- Vite + React + TypeScript + Tailwind CSS + shadcn/ui (registry components).
- Admin shell: grouped sidebar, breadcrumbs, command palette, locale switch, light/dark monochrome toggle and staff menu.
- Strict monochrome design tokens in `src/index.css`: neutral grays for borders and surfaces, black/white for text and primary actions. No brand or status colors.
- shadcn primitives are used as shipped; component classes are not overridden with custom radii or heights.
- Sign-in against `POST /api/v1/auth/login`; session kept in `sessionStorage`, never `localStorage`.
- Kiswahili-first copy with a working English toggle on the login screen and in the shell.
- Dashboard showing module readiness with no invented figures.
- Remori website projects/documents list (including drafts), create, edit, publish/unpublish and delete using the admin API.
- Routes are lazy-loaded so the CMS/form code is not in the initial bundle.
- Other modules show explicit "not connected" states until their admin APIs exist.
- WhatsApp operations: `/whatsapp` provides connection status, QR pairing, reconnect/disconnect/logout controls, manual message queueing and message history through authenticated admin APIs.

## Setup

```bash
cd admin-portal
npm install
cp .env.example .env
# set VITE_API_URL to the API base URL (production: https://vikoba-kidigitali-4hhi.onrender.com)
npm run dev
```

When `VITE_API_URL` is unset, the portal opens in **preview mode**. It shows the shell and honest empty states but performs no data requests and blocks sign-in.

## shadcn/ui

Components come from the pinned shadcn registry. The preferred path is the shadcn MCP server; if MCP is not registered in the agent environment, use the CLI fallback:

```bash
npx shadcn@latest add button card table dialog field select switch badge alert skeleton
```

Do not hand-roll UI controls or import React Native components here.

## Design system

`src/index.css` defines black, white and neutral gray tokens for both light and dark mode. Keep new screens on these tokens and compose them from `src/components/ui/*`. Shared layout pieces live in `src/components/common/` (`PageHeader`, state panels, website tabs).

## Scripts

```bash
npm run dev      # dev server
npm run build    # typecheck + production bundle
npm run lint     # oxlint
npm run preview  # serve the production build
```

## API conventions

- Base URL: `VITE_API_URL`; all paths under `/api/v1`.
- Success: `{ data, meta? }`; errors: `{ error: { code, message, requestId } }`.
- Admin endpoints must enforce server-side RBAC. The current Remori CMS guard uses `REMORI_ADMIN_USER_IDS`; RBAC migration is specified in the PRD.
- Admin listing uses `GET /admin/website/projects` and `GET /admin/website/documents`; these return drafts too and include `id`, `published` and `sortOrder`. The public website endpoints remain published-only and are used by `remori-website/`.
