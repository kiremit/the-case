const V = 'case-11', SHELL = ['./', 'index.html', 'app.js', 'retro.js', 'vision.js', 'gift.js', 'beast.js', 'reel.js', 'fun.js', 'pack.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'lib/px700.woff2', 'lib/j10.woff2', 'lib/b500.woff2'];
const LIB = ['lib/tesseract.min.js', 'lib/worker.min.js', 'lib/tesseract-core-simd-lstm.wasm.js', 'lib/eng.traineddata.gz'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL).then(() => Promise.all(LIB.map(f => c.add(f).catch(() => {}))))));
});
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('case-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const get = () => fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (hit) { if (!u.pathname.includes('/lib/')) e.waitUntil(get().catch(() => {})); return hit; }
    return get();
  }));
});
