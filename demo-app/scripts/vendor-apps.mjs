// Copies Business Suite app sources from a local flutics-apps checkout into demo-app/apps/.
// Usage: node scripts/vendor-apps.mjs <flutics-apps checkout> [ref]
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SLUGS = ['command-center', 'sales', 'billing', 'inventory', 'shipping', 'production', 'inbox', 'import'];

const [checkout, ref = 'origin/main'] = process.argv.slice(2);
if (!checkout) throw new Error('usage: node scripts/vendor-apps.mjs <flutics-apps checkout> [ref]');
const repo = resolve(checkout);
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { maxBuffer: 1 << 28 });
const commit = git('rev-parse', `${ref}^{commit}`).toString().trim();

const appsDir = fileURLToPath(new URL('../apps', import.meta.url));
const versions = {};
for (const slug of SLUGS) {
  const src = join(repo, 'apps', slug);
  const dest = join(appsDir, slug);
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  for (const name of ['flutics.yaml', 'src']) cpSync(join(src, name), join(dest, name), { recursive: true });
  const fixtures = join(src, 'tests/fixtures');
  const bf = join(dest, 'fixtures');
  rmSync(bf, { recursive: true, force: true });
  if (existsSync(fixtures)) cpSync(fixtures, bf, { recursive: true });
  const yaml = readFileSync(join(dest, 'flutics.yaml'), 'utf8').match(/^version:\s*([^\n]+)/m);
  versions[slug] = { version: yaml?.[1]?.trim() ?? '', commit };
}
writeFileSync(join(appsDir, 'SOURCE.json'), JSON.stringify({ repo: 'flutics/flutics-apps', commit, apps: versions }, null, 2) + '\n');