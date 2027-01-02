# Flutics marketing site and browser demo

Two Vite + React apps in one repo:

| App | URL | Build command | Output |
|---|---|---|---|
| Marketing site, including the demo | https://flutics.com and https://flutics.com/demo | `npm run build` | `site-output/www` |
| Demo alone (legacy hostname) | https://demo.flutics.com → https://flutics.com/demo | — | — |

`npm run build` builds the demo and copies it into the site (`scripts/add-demo.mjs`). `npm run dev` serves the marketing site only; use `npm run dev:demo` for the demo. Do not deploy `site-output/` from this machine; connect the repo to Cloudflare Pages (see below).

Developer docs are served at `/docs` (and `/docs/build-an-app`, `/docs/manifest`, `/docs/cross-app`, `/docs/cli`, `/docs/dolibarr-migration`, `/docs/skills`); sources live in `src/docs/`.

## Contributing

After clone, enable local checks: `git config core.hooksPath .githooks` (typechecks the site and demo-app and runs their tests).

## Local preview

```bash
npm install
npm run dev          # marketing, http://127.0.0.1:5173
npm run dev:demo     # demo,      http://127.0.0.1:5174
npm run build
npm run preview      # marketing build, :4173
npm run preview:demo # demo build,      :4174
npm run test:e2e     # Playwright smoke tests (needs `npm run build` and `npx playwright install chromium` first)
```

Unknown paths must fall back to `index.html` (SPA). `public/_redirects` and `public/_headers` are copied into each build for Cloudflare Pages. `public/robots.txt`, `public/sitemap.xml`, and `public/manifest.webmanifest` are served as static files (Cloudflare and `scripts/serve.mjs` resolve them before the SPA fallback).

## Cloudflare Pages (two projects, same repo)

Create **two** Pages projects from this repository. Do not start a deploy until the custom domains are ready.

**Project 1 — flutics.com**
- Production branch: `main`
- Build command: `npm run build:www` (includes the demo)
- Build output directory: `site-output/www`
- Custom domain: `flutics.com` (and `www.flutics.com` if you want it)

**demo.flutics.com (redirect, not a second Pages project)**

If `demo.flutics.com` shows “Organization not found”, DNS is hitting the hosted org router (`<org>.flutics.com`), not Cloudflare Pages. Prefer a **zone redirect** in the Cloudflare dashboard for `flutics.com`:

- **Rule:** hostname equals `demo.flutics.com`
- **Action:** dynamic redirect to `https://flutics.com/demo` (301, preserve path optional)

Remove any `demo` org CNAME to the app origin unless you intend a real `demo` workspace. The supported public demo is only `https://flutics.com/demo` from Project 1.

Root directory: repository root (leave empty). Node version: 22.18 or newer (the build imports TypeScript directly; `.node-version` pins it).

Other hosts, not part of this repo: `login.flutics.com` (sign-in), and `https://<org>.flutics.com` for each organization (MCP at `https://<org>.flutics.com/mcp`).

## Contact form

The form posts to `functions/api/contact.ts`, which Cloudflare Pages deploys with the site. It emails enquiries through Cloudflare Email Sending. Until it is set up, the form says the message was not sent and shows the email address.

1. In Cloudflare, onboard `flutics.com` as a sending domain, and make the recipient reachable: on the free plan Email Sending only delivers to verified destination addresses; any recipient needs Workers Paid.
2. Create an API token that may send email.
3. In the Pages project, set `CLOUDFLARE_ACCOUNT_ID` and the secret `EMAIL_API_TOKEN`. Optional: `CONTACT_TO` (default `hello@flutics.com`) and `CONTACT_FROM` (default `website@flutics.com`).
4. The function limits each client IP to five posts per ten minutes, counted per Cloudflare location. A Cloudflare rate limiting rule is optional extra protection.
5. Redeploy and send a test message.

## Demo

The demo at [flutics.com/demo](https://flutics.com/demo) is the Flutics workspace shell and app toolchain, with `/api/v1` answered in the browser and all data kept in IndexedDB. It opens the **Approvals** starter app in English (from the `approvals` template in [flutics/flutics](https://github.com/flutics/flutics)), with the shell in English by default. The demo bar links to the **Lumina Bronze** Business Suite sample vendored from [flutics-apps](https://github.com/flutics/flutics-apps): English app screens (`labels.en` / i18n) with fictional Brazilian sample records (company names, SKUs, and amounts as seeded in each app’s fixtures). `/business-suite` opens the suite home directly. Versions and commits are in `demo-app/apps/SOURCE.json` and `demo-app/shell/SOURCE.json`.

| Path | What it is |
|---|---|
| `demo-app/shell/` | Build output of the shell and toolchain from the public `flutics/flutics` repo. `SOURCE.json` records the commit. Do not edit by hand. |
| `demo-app/backend/` | The in-browser backend: seed data, fixture-backed API handlers, IndexedDB storage and the demo bar. |
| `demo-app/apps/` | Vendored apps: `approvals` (English, from core template) plus Business Suite manifests and `src/`. |

```bash
npm run dev:demo     # build, then serve on http://127.0.0.1:5174
npm run build:demo   # site-output/demo
npm run preview:demo # serve site-output/demo on http://127.0.0.1:4174
npm --prefix demo-app test
npm run test:e2e -- tests/smoke.spec.ts
# Refresh shell + Business Suite apps (one command; clones not required if you pass checkouts):
node demo-app/scripts/refresh-demo.mjs <flutics checkout> <flutics-apps checkout> [shell-ref] [apps-ref]
```

`vendor-apps.mjs` overwrites only the Business Suite slugs and **keeps** the `approvals` entry in `demo-app/apps/SOURCE.json`. Refresh **Approvals** separately from [flutics/flutics](https://github.com/flutics/flutics) (`internal/scaffold` `approvals` template at the commit you ship): update `demo-app/apps/approvals/` (`flutics.yaml`, `src/`, fixtures) and bump the `approvals` block in `SOURCE.json` (`repo`, `version`, `commit`). Reconcile `demo-app/backend/approvals.ts` with the template rules if handlers change.

The demo build applies the same `formatDate` fix as [flutics#277](https://github.com/flutics/flutics/pull/277) to the vendored toolchain `@flutics/sdk` (`demo-app/scripts/build.mjs` writes `sdk.js` over `sdk-core.js`: `o.timeStyle ? toLocaleString : toLocaleDateString`). Until the vendored shell is rebuilt from a core commit that includes #277, the shell bundle can still call Intl with `timeStyle` in settings UI (for example invite expiry); refresh `demo-app/shell/` via `vendor-shell.mjs` after that lands — do not edit minified `shell/web` assets by hand.

It is not a hosted Flutics server. There is no real session, SSO, row-level security, MCP, separate content domain, or file and webhook pipeline. Queries are JavaScript stand-ins backed by `fixture-store.json` (built from each app’s test fixtures). **Reset demo** restores the sample data. Playwright smoke tests open every Business Suite demo app at 1440×900 and 390×844.

## Copy rules

English (en-US) throughout. Lead with internal apps first: teams and agents build and run tools on Postgres with shared permissions and an audit log. Business Suite is a **Pilot** sample (order-to-cash / procure-to-pay), not the product headline — full module copy lives on `/business-suite`. Keep manifest/CLI detail in docs and Resources. The live demo opens the English Approvals app; the suite sample (English UI, Portuguese fictional records) is one click away in the demo bar. Marketplace and Publisher URLs live in `src/config.ts`. No prices, testimonials, or customer logos. Do not use “safely” or “safe” in marketing copy until an outside security test is published. Say “BI”, not analytics. The only email address is hello@flutics.com. Fictional demo data only.
