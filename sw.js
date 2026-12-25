const V = 'case-27', SHELL = ['./', 'index.html', 'app.js', 'retro.js', 'vision.js', 'gift.js', 'weather.js', 'feast.js', 'beast.js', 'pets.js', 'reel.js', 'fun.js', 'pack.js', 'run.js', 'desk.js', 'arena.js', 'foes.js', 'props.js', 'hop.js', 'rush.js', 'zone.js', 'whos.js', 'hats.js', 'fight.js', 'trade.js', 'keep.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'lib/px700.woff2', 'lib/j10.woff2', 'lib/b500.woff2'];
const LIB = ['lib/tesseract.min.js', 'lib/worker.min.js', 'lib/tesseract-core-simd-lstm.wasm.js', 'lib/eng.traineddata.gz'];
const num = k => +(/^case-(\d+)$/.exec(k)?.[1] || 0), fresh = f => new Request(f, { cache: 'reload' });
/* a version is loaded completely, straight from the server, or not at all. It waits until the app asks for it or is closed.
   His cards are not in here: they live in the phone's database, which no update touches */
self.addEventListener('install', e => e.waitUntil((async () => {
  const old = Math.max(0, ...(await caches.keys()).filter(k => k !== V).map(num)), c = await caches.open(V);
  await c.addAll(SHELL.map(fresh)); await Promise.all(LIB.map(f => c.add(f).catch(() => {}))); if (old < 12) await self.skipWaiting();
})()));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => num(x) && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit;
    const r = await fetch(e.request); if (r.ok && u.pathname.includes('/lib/')) c.put(e.request, r.clone()); return r;
  }));
});
