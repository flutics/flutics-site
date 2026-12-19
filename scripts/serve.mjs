// Local preview of a build output, following the same route fallbacks as public/_redirects.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';

const root = resolve(process.argv[2] ?? 'site-output/www');
const port = Number(process.argv[3] ?? 4173);
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

createServer((req, res) => {
  // Prefixed rather than resolved: a request for '//' is not a valid relative URL.
  const { pathname } = new URL(`http://localhost${req.url}`);
  let file = join(root, pathname);
  if (file !== root && !file.startsWith(root + sep)) file = root;
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) {
    const demo = join(root, 'demo.html');
    file = /^\/(demo$|w\/)/.test(pathname) && existsSync(demo) ? demo : join(root, 'index.html');
  }
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`));
