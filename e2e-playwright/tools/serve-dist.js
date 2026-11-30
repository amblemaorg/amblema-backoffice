// Minimal static server for the compiled backoffice (E2E only), with SPA fallback.
// Usage: node tools/serve-dist.js <dist-dir> <port>
// Bound to 127.0.0.1: never exposed outside the machine.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const [root = '.dist', port = '2006'] = process.argv.slice(2);
const ROOT = path.resolve(root);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.webmanifest': 'application/manifest+json',
};

if (!fs.existsSync(path.join(ROOT, 'index.html'))) {
  console.error(`No index.html in ${ROOT}. Build it first (see README).`);
  process.exit(1);
}

http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  let file = path.join(ROOT, urlPath);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    file = path.join(ROOT, 'index.html'); // Angular routes
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(Number(port), '127.0.0.1', () => console.log(`serving ${ROOT} on http://localhost:${port}`));
