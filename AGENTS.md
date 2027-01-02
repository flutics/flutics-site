# AGENTS.md

Instructions for coding agents working in this repository.

## Engineering standards

1. **Subtract before you add:** delete dead code and weight first; smallest diff that solves the problem; no speculative abstractions, one-caller wrappers, or unnecessary layers.
2. **Model the domain:** define core types and data shapes first; encode stateful logic in types, state machines, or tables/registries instead of scattered conditionals; make illegal states unrepresentable.
3. **Boundary discipline and low reader load:** validate and parse external input at system boundaries; trust internal types; keep business logic pure; shrink mutable scope.
4. **Fix root causes and prove it works:** trace bugs to the first point of failure (guards only for legitimate states); test observable behavior, not internals; verify against the real build/test artifact, not “it compiles”.
5. **Migrate callers then delete legacy APIs:** no throwaway compatibility shims; migrate and delete in one wave.
6. **Encode lessons in structure:** prefer lints, types, tests, or scripts over more prose rules.
7. **Lean PRs and autonomy:** make reversible choices without blocking; open PRs ready for review titled `type(scope): subject` with a concise body (≤40 lines: Why, What changed, Scope, Verification).

## Repo hygiene

- Git author `flutics <354431609+flutics@users.noreply.github.com>`; no co-author trailers; never `git commit --no-verify`.
- Product name is **Flutics** only in copy, metadata, and demo data; no personal names or personal email domains on the public site.
- Keep marketing and demo UI concise; no filler instructional text in the product surfaces.

## Always keep docs current

- Update `README.md` when build commands, Cloudflare Pages settings, domains, or demo behavior change.
- New public screenshots belong under `docs/screenshots/` or `public/screens/` as appropriate.

## Project map

```
src/                 marketing site (Vite + React)
src/docs/            in-site developer documentation (/docs)
functions/           Cloudflare Pages Functions: api/ (contact form), assets/ (404 for a missing file)
demo-app/            browser demo shell + sample apps (inventory, sales, billing)
scripts/             add-demo.mjs, serve.mjs, tests
public/              static assets, `_redirects` and `_headers` for Pages SPA routing
site-output/         build output (not committed): www embeds demo; demo is standalone
```

Production hosts: `flutics.com` (marketing + `/demo`). Redirect `demo.flutics.com` to `/demo` at the zone (see README). Refresh vendored shell/apps with `node demo-app/scripts/refresh-demo.mjs`.

## Build, verify, and preview

Node ≥22.18 (`package.json` engines).

```bash
npm install
npm run dev              # marketing — http://127.0.0.1:5173
npm run dev:demo         # demo-app dev
npm run build            # tsc, vite build, demo build, copy into www
npm run build:www        # same as build (Pages command for flutics.com)
npm run build:demo       # demo-only output to site-output/demo
npm run preview          # serve site-output/www
npm run preview:demo     # serve site-output/demo
npm test                 # node --test scripts/*.test.mjs
```

Demo-app tests: `npm test --prefix demo-app`.

After clone: `git config core.hooksPath .githooks` — typechecks site and demo-app and runs their tests on commit.

Do not deploy `site-output/` manually from a laptop; Cloudflare Pages builds from the repo (`build:www` / `build:demo` per project README).

## Contact API

`functions/api/contact.ts` runs on Cloudflare Pages; exercise it via `scripts/contact.test.mjs` (`npm test`).
