# Flutics marketing site and browser demo

Two Vite + React apps in one repo:

| App | URL | Build command | Output |
|---|---|---|---|
| Marketing site, including the demo | https://flutics.com and https://flutics.com/demo | `npm run build` | `site-output/www` |
| Demo alone (optional) | https://demo.flutics.com | `npm run build:demo` | `site-output/demo` |

`npm run build` builds the demo and copies it into the site (`scripts/add-demo.mjs`). `npm run dev` serves the marketing site only; use `npm run dev:demo` for the demo. Do not deploy `site-output/` from this machine; connect the repo to Cloudflare Pages (see below).

## Contributing

After clone, enable local checks: `git config core.hooksPath .githooks` (runs TypeScript `tsc --noEmit` on the site and demo-app when present).

## Local preview

```bash
npm install
npm run dev          # marketing, http://127.0.0.1:5173
npm run dev:demo     # demo,      http://127.0.0.1:5174
npm run build
npm run preview      # marketing build, :4173
npm run preview:demo # demo build,      :4174
```

Unknown paths must fall back to `index.html` (SPA). `public/_redirects` and `public/_headers` are copied into each build for Cloudflare Pages.

## Cloudflare Pages (two projects, same repo)

Create **two** Pages projects from this repository. Do not start a deploy until the custom domains are ready.

**Project 1 — flutics.com**
- Production branch: `main`
- Build command: `npm run build:www` (includes the demo)
- Build output directory: `site-output/www`
- Custom domain: `flutics.com` (and `www.flutics.com` if you want it)

**Project 2 — demo.flutics.com**
- Production branch: `main`
- Build command: `npm run build:demo`
- Build output directory: `site-output/demo`
- Custom domain: `demo.flutics.com`

Root directory: repository root (leave empty). Node version: 20 or newer.

Other hosts, not part of this repo: `docs.flutics.com` (documentation), `login.flutics.com` (sign-in), and `https://<org>.flutics.com` for each organization (MCP at `https://<org>.flutics.com/mcp`).

## Demo

The demo at [flutics.com/demo](https://flutics.com/demo) is the real Flutics 0.9.0 workspace shell and app toolchain, with the Go `/api/v1` backend emulated in the browser by PGlite (Postgres in WASM, IndexedDB). It boots into the Alder Light Co. workspace (fictional, en-US, USD) with three apps: Sales CRM (the real product app), Inventory, and Billing.

```bash
npm run dev:demo     # http://127.0.0.1:5174
npm run build:demo   # site-output/demo
npm run preview:demo # http://127.0.0.1:4174
```

Cloudflare Pages project for demo.flutics.com: build command `npm run build:demo`, output `site-output/demo`.

It is not a hosted Flutics server: there is no real session cookie, SSO, RLS enforcement, MCP, sandboxed cross-origin content domain, or file/webhook pipeline. **Reset demo** reseeds the in-browser database.


## Copy rules

English (en-US) throughout. Write for non-technical users: Flutics is the company’s digital hub; keep implementation detail to the IT section. No prices, testimonials, or customer logos. Say “BI”, not analytics. No email addresses in marketing copy. Fictional demo data only.
