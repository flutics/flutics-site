// One command to refresh vendored shell + Business Suite apps.
// Usage: node scripts/refresh-demo.mjs <flutics checkout> <flutics-apps checkout> [shell-ref] [apps-ref]
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [flutics, apps, shellRef = 'origin/main', appsRef = 'origin/main'] = process.argv.slice(2);
if (!flutics || !apps) throw new Error('usage: node scripts/refresh-demo.mjs <flutics> <flutics-apps> [shell-ref] [apps-ref]');
const dir = fileURLToPath(new URL('.', import.meta.url));
const run = (script, ...args) => execFileSync('node', [script, ...args], { cwd: dir, stdio: 'inherit' });
run('vendor-shell.mjs', flutics, shellRef);
run('vendor-apps.mjs', apps, appsRef);
console.log('demo vendored — run npm run build in demo-app to verify');