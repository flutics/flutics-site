// Assembles the static demo: the vendored Flutics shell and toolchain, the in-browser backend, and the sample apps.
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SLUGS, loadApp } from './apps.mjs';
import { APP_IDS } from '../backend/seed.ts';

const path = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const out = path('../site-output/demo');
const apps = SLUGS.map(loadApp);
const esbuild = { bundle: true, minify: true, target: 'es2022', legalComments: 'none', logLevel: 'warning' };

function replace(html, find, value) {
  if (!html.includes(find)) throw new Error(`shell index.html no longer contains ${find}`);
  return html.replace(find, () => value);
}

rmSync(out, { recursive: true, force: true });
cpSync(path('shell/web'), out, { recursive: true });
cpSync(path('shell/tc'), `${out}/tc`, { recursive: true });
cpSync(path('public'), out, { recursive: true });

// Match flutics core fix/format-date-time (PR #277): @flutics/sdk formatDate in vendored tc.
function patchToolchainSdk(root) {
  const sdk = `${root}/sdk.js`;
  const core = `${root}/sdk-core.js`;
  writeFileSync(core, readFileSync(sdk, 'utf8'));
  writeFileSync(
    sdk,
    `export * from './sdk-core.js';
export { default } from './sdk-core.js';
import { getLocale } from './sdk-core.js';

function resolveIntlLocale(locale) {
  return locale === 'pt-BR' ? 'pt-BR' : 'en-US';
}

/** Format a date with Intl for the active app locale (or an explicit locale). */
export function formatDate(value, opts = { month: 'short', day: 'numeric', year: 'numeric' }, locale = getLocale()) {
  if (value == null || value === '') return '—';
  const dateOnly = typeof value === 'string' && /^\\d{4}-\\d{2}-\\d{2}$/.test(value);
  const o = dateOnly ? { ...opts, timeZone: 'UTC' } : opts;
  // toLocaleDateString throws on timeStyle.
  return o.timeStyle ? new Date(value).toLocaleString(resolveIntlLocale(locale), o) : new Date(value).toLocaleDateString(resolveIntlLocale(locale), o);
}
`,
  );
}
patchToolchainSdk(`${out}/tc/2026.10`);

const backend = await build({
  ...esbuild,
  entryPoints: [path('backend/browser.ts')],
  format: 'iife',
  entryNames: 'demo-backend-[hash]',
  outdir: `${out}/assets`,
  define: { __APPS__: JSON.stringify(apps) },
  metafile: true,
});
const script = `<script src="/${Object.keys(backend.metafile.outputs)[0].replace(/^.*?(?=assets\/)/, '')}"></script>`;

let shell = readFileSync(`${out}/index.html`, 'utf8');
shell = replace(shell, '<title>Flutics</title>', `<title>Flutics demo</title>\n    ${script}\n    <style>${readFileSync(path('backend/bar.css'), 'utf8')}</style>`);
shell = replace(
  shell,
  '<div id="root"></div>',
  `<div class="demo-bar"><a class="demo-bar-brand" href="/" aria-label="Flutics demo"><img src="/favicon.svg" width="18" height="18" alt=""><span class="demo-bar-brand-text">Flutics demo</span></a><a class="demo-bar-nav" href="/w/lumina/home" data-demo-nav="suite">Business Suite</a><a class="demo-bar-nav" href="/w/lumina/apps/approvals" data-demo-nav="approvals">Approvals</a><span id="demo-note" role="status"></span><button id="demo-reset" type="button">Reset demo</button></div>
    <div id="root"><div class="boot" role="status"><span class="boot-spin" aria-hidden="true"></span><h1>Loading the demo…</h1><p>Preparing your workspace in the browser.</p></div></div>`,
);
writeFileSync(`${out}/index.html`, shell);

const external = ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', 'antd', '@ant-design/icons', 'dayjs', 'i18next', 'react-i18next', '@flutics/sdk'];
for (const app of apps) {
  const tc = `/tc/${app.toolchain}`;
  const dir = `${out}/apps/${app.slug}`;
  mkdirSync(`${dir}/v/${app.version}`, { recursive: true });
  await build({ ...esbuild, entryPoints: [path(`apps/${app.slug}/src/main.tsx`)], format: 'esm', jsx: 'automatic', external, outfile: `${dir}/v/${app.version}/app.js` });
  const files = { 'react/jsx-runtime': 'react-jsx-runtime', 'react-dom/client': 'react-dom-client', '@ant-design/icons': 'icons', '@flutics/sdk': 'sdk' };
  const imports = Object.fromEntries(external.map((name) => [name, `${tc}/${files[name] ?? name}.js`]));
  const config = {
    app: app.slug,
    app_id: APP_IDS[app.slug],
    name: app.name,
    version: app.version,
    toolchain: app.toolchain,
    bundle: `/apps/${app.slug}/v/${app.version}/app.js`,
    api: `/api/v1/rt/apps/${APP_IDS[app.slug]}`,
    shell: '',
  };
  writeFileSync(
    `${dir}/index.html`,
    `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${app.name}</title>
<link rel="stylesheet" href="${tc}/host.css">
<script type="importmap">${JSON.stringify({ imports })}</script>
<script type="application/json" id="flutics-config">${JSON.stringify(config).replace(/</g, '\\u003c')}</script>
<script>
// A static build cannot know its origin ahead of time.
var el = document.getElementById('flutics-config');
var cfg = JSON.parse(el.textContent);
cfg.shell = location.origin;
cfg.api = location.origin + cfg.api;
el.textContent = JSON.stringify(cfg);
</script>
${script}
<script type="module" src="${tc}/host.js"></script>
</head>
<body><div id="root"></div></body>
</html>
`,
  );
}
console.log(`demo → ${out}`);
