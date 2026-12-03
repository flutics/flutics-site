// Refreshes demo-app/shell from a local flutics checkout: node scripts/vendor-shell.mjs <path> [ref]
// Only build output is committed; the shell source is never copied into this repo.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [checkout, ref = 'origin/main'] = process.argv.slice(2);
if (!checkout) throw new Error('usage: node scripts/vendor-shell.mjs <flutics checkout> [ref]');
const repo = resolve(checkout);
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { maxBuffer: 1 << 28 });
const commit = git('rev-parse', `${ref}^{commit}`).toString().trim();
const version = git('show', `${commit}:VERSION`).toString().trim();

const tmp = mkdtempSync(join(tmpdir(), 'flutics-shell-'));
try {
  execFileSync('tar', ['-x', '-C', tmp], { input: git('archive', commit, 'web') });
  const web = join(tmp, 'web');
  for (const args of [['ci'], ['run', 'build']]) execFileSync('npm', args, { cwd: web, stdio: 'inherit' });
  const shell = fileURLToPath(new URL('../shell', import.meta.url));
  rmSync(shell, { recursive: true, force: true });
  cpSync(join(web, 'dist'), join(shell, 'web'), { recursive: true });
  cpSync(join(web, 'dist-toolchain'), join(shell, 'tc'), { recursive: true });
  writeFileSync(join(shell, 'SOURCE.json'), JSON.stringify({ repo: 'flutics/flutics', commit, version }, null, 2) + '\n');
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
