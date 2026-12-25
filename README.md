# Flutics marketing site and browser demo

Two Vite + React apps in one repo:

| App | URL | Build command | Output |
|---|---|---|---|
| Marketing site, including the demo | https://flutics.com and https://flutics.com/demo | `npm run build` | `site-output/www` |
| Demo alone (optional) | https://demo.flutics.com | `npm run build:demo` | `site-output/demo` |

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

**Project 2 — demo.flutics.com**
- Production branch: `main`
- Build command: `npm run build:demo`
- Build output directory: `site-output/demo`
- Custom domain: `demo.flutics.com`

Root directory: repository root (leave empty). Node version: 22.18 or newer (the build imports TypeScript directly; `.node-version` pins it).

Other hosts, not part of this repo: `login.flutics.com` (sign-in), and `https://<org>.flutics.com` for each organization (MCP at `https://<org>.flutics.com/mcp`).

## Contact form

The form posts to `functions/api/contact.ts`, which Cloudflare Pages deploys with the site. It emails enquiries through Cloudflare Email Sending. Until it is set up, the form says the message was not sent and shows the email address.

1. In Cloudflare, onboard `flutics.com` as a sending domain, and make the recipient reachable: on the free plan Email Sending only delivers to verified destination addresses; any recipient needs Workers Paid.
2. Create an API token that may send email.
3. In the Pages project, set `CLOUDFLARE_ACCOUNT_ID` and the secret `EMAIL_API_TOKEN`. Optional: `CONTACT_TO` (default `hello@flutics.com`) and `CONTACT_FROM` (default `website@flutics.com`).
4. Add a Cloudflare rate limiting rule for `/api/contact`; the form only has a hidden-field spam trap.
5. Redeploy and send a test message.

## Demo

The demo at [flutics.com/demo](https://flutics.com/demo) (same build as [demo.flutics.com](https://demo.flutics.com)) is the Flutics workspace shell and app toolchain, with `/api/v1` answered in the browser and all data kept in IndexedDB. It opens the Alder Light Co. workspace (fictional) with six sample apps: Command Center, Sales, Billing, Inventory, Dolibarr Import and Manifest Studio. The full suite also includes Shipping, Production and Inbox on hosted Flutics.

| Path | What it is |
|---|---|
| `demo-app/shell/` | Build output of the shell and toolchain from the private `flutics/flutics` repo. `SOURCE.json` records the commit. Do not edit by hand. |
| `demo-app/backend/` | The in-browser backend: seed data, API handlers, IndexedDB storage and the demo bar. |
| `demo-app/apps/` | The six sample apps and their manifests. |

```bash
npm run dev:demo     # build, then serve on http://127.0.0.1:5174
npm run build:demo   # site-output/demo
npm run preview:demo # serve site-output/demo on http://127.0.0.1:4174
npm --prefix demo-app test
node demo-app/scripts/vendor-shell.mjs <flutics checkout> [ref]   # refresh the shell
```

It is not a hosted Flutics server. There is no real session, SSO, row-level security, MCP, separate content domain, or file and webhook pipeline. Queries are JavaScript stand-ins for the SQL in each manifest. **Reset demo** restores the sample data.

## Copy rules

English (en-US) throughout. Lead with product value in plain language (Flutics is the company’s digital hub; Business Suite is the order-to-cash and procure-to-pay core). Keep implementation detail to the AI developer example, Platform and Resources. Say honestly that the browser demo includes Command Center, Sales, Billing, Inventory, Dolibarr Import and Manifest Studio. Marketplace and Publisher URLs live in `src/config.ts`. No prices, testimonials, or customer logos. Say “BI”, not analytics. The only email address is hello@flutics.com. Fictional demo data only.
