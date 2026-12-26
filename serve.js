// Tiny static server for local play: `npm start`, then open http://localhost:1922
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)), port = +process.env.PORT || 1922;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8' };
http.createServer((q, r) => {
  let p; try { p = path.normalize(path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0]))); } catch { r.writeHead(400).end('That is not an address, old sport.'); return; }
  if (p.includes('\0')) { r.writeHead(400).end(); return; }
  if (p !== root && !p.startsWith(root + path.sep)) { r.writeHead(403).end(); return; }
  const f = fs.existsSync(p) && fs.statSync(p).isDirectory() ? path.join(p, 'index.html') : p;
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404).end('Not found, old sport.'); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(b); });
}).on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is taken. Try: PORT=${port + 1} npm start` : e.message); process.exit(1); }).listen(port, '127.0.0.1', () => console.log(`Old Money Never Dies: http://localhost:${port}`));
