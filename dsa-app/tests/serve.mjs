// Local test server with the same headers as vercel.json, and with the server part (/api).
// Usage: node tests/serve.mjs [port] [address of a Postgres database: then the login works with test keys]
import http from 'node:http'; import { readFileSync, statSync, createReadStream } from 'node:fs'; import { extname, join, normalize } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = fileURLToPath(new URL('..', import.meta.url)), C = JSON.parse(readFileSync(R + 'vercel.json', 'utf8')), port = +process.argv[2] || 8123, db = process.argv[3];
let token; if (db === 'real') { /* keys from the environment */ } else if (db) { const k = await import('./testkeys.mjs'); k.setup(db); token = k.token; } const { handle } = await import('../lib/server.js');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.zip': 'application/zip', '.txt': 'text/plain', '.py': 'text/x-python' };
http.createServer(async (q, a) => {
  const p = decodeURIComponent(q.url.split('?')[0]); for (const h of C.headers) if (new RegExp('^' + h.source + '$').test(p)) for (const k of h.headers) a.setHeader(k.key, k.value);
  if (token && p === '/test-token') { const u = new URL(q.url, 'http://x').searchParams.get('u'); a.end(token(u, `http://${q.headers.host}`)); return; }
  if (p.startsWith('/api/')) { const b = []; for await (const c of q) b.push(c); const r = await handle(new Request(`http://${q.headers.host}${q.url}`, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(b) })); r.headers.forEach((v, k) => a.setHeader(k, v)); a.writeHead(r.status); a.end(await r.text()); return; }
  const f = join(R, 'public', normalize(p.endsWith('/') ? p + 'index.html' : p)); let s; try { s = statSync(f); if (!s.isFile()) throw 0; } catch { a.writeHead(404); a.end('not found'); return; }
  a.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); a.setHeader('Accept-Ranges', 'bytes'); const m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
  if (m && (m[1] || m[2])) { const from = m[1] ? +m[1] : s.size - +m[2], to = m[1] && m[2] ? Math.min(+m[2], s.size - 1) : s.size - 1; a.writeHead(206, { 'Content-Range': `bytes ${from}-${to}/${s.size}`, 'Content-Length': to - from + 1 }); createReadStream(f, { start: from, end: to }).pipe(a); return; }
  a.writeHead(200, { 'Content-Length': s.size }); if (q.method === 'HEAD') a.end(); else createReadStream(f).pipe(a);
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port + '/'));
