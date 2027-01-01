// Makes the app work without internet. Small files: newest version first, the saved copy when offline.
// Python and the books are big, so they are saved only when the person asks for it (Settings).
const SMALL = 'dsa-app-1', BIG = 'dsa-big-1';
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(SMALL), list = await (await fetch('files.json', { cache: 'no-cache' })).json();
  // Eight at a time, so a slow phone is not flooded with requests.
  for (let i = 0; i < list.length; i += 8) await Promise.all(list.slice(i, i + 8).map(async u => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(u + ' ' + r.status); await c.put(u, r); }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('dsa-') && k !== SMALL && k !== BIG) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || r.headers.has('range')) return;
  if (/\/(vendor|books)\//.test(u.pathname)) { e.respondWith(caches.match(r, { ignoreSearch: true }).then(x => x || fetch(r))); return; }
  e.respondWith((async () => {
    const c = await caches.open(SMALL), old = await c.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' ? await c.match('index.html') : undefined);
    const net = fetch(r).then(x => { if (x.ok && x.type === 'basic') c.put(r, x.clone()); return x; });
    if (!old) return net;
    // A very slow connection must not block the app: after 2.5 seconds the saved copy is used.
    return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(() => ok(old), 2500))]);
  })());
});
