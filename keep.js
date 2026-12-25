'use strict';
/* updates without losing anything: a bar when a new version is ready, safety copies, and a reminder to back up */
const APP = 28, NEWS = 'Who\'s That? is easier now, and Zone Out got a surprise!';
const keep = (() => {
  let reg = null, asked = 0; const bar = $('upd'), DAYS = 30;
  /* safety copies: all facts about the cards, in a database of their own. Photos stay where they are */
  const box = () => new Promise((ok, no) => { const r = indexedDB.open('the-case-safe', 1); r.onupgradeneeded = () => r.result.createObjectStore('snaps', { keyPath: 'at' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const run = async (mode, fn) => { const d = await box(); try { return await new Promise((ok, no) => { const t = d.transaction('snaps', mode), r = fn(t.objectStore('snaps')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
  const all = async () => (await run('readonly', s => s.getAll()).catch(() => [])).sort((a, b) => b.at - a.at);
  async function snap(why) {
    if (!cards.length) return; const S = await all(), at = Date.now(), L = cards.map(c => { const k = { ...c }; for (const f of PH) delete k[f]; return k; });
    await run('readwrite', s => { s.put({ at, why, v: +localStorage.ver || 0, cards: L, me: extras.save() }); for (const x of S.slice(3)) s.delete(x.at); }).catch(() => {});
  }
  /* bringing a copy back only adds and repairs. Cards added later stay */
  async function bring(at) {
    const S = (await all()).find(x => x.at === at); if (!S) return; await snap('Before going back'); let n = 0;
    const [keys, pics] = await tx('readonly', (s, p) => [p.getAllKeys(), p.getAll()]), M = new Map(keys.map((k, i) => [k, pics[i]]));
    for (const x of S.cards) { const k = safeCard(x); if (!k) continue; const now = cards.find(c => c.id === k.id), c = now || k; delete k.photo; delete k.thumb; delete k.raw; if (now) Object.assign(now, k); else { for (const f of PH) if (M.has(k.id + ':' + f)) c[f] = M.get(k.id + ':' + f); cards.push(c); } bin.back(k.id); await put(c); n++; }
    extras.load(S.me); closeSlip(); draw(); toast(`${n} ${n === 1 ? 'card' : 'cards'} brought back`);
  }
  async function list() {
    const S = await all(), day = t => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    $('slip').innerHTML = `<h2>Safety copies</h2><p>${S.length ? 'Made by itself before every update and once a week. Going back repairs your cards and never removes newer ones.' : 'None yet. The app makes one before every update.'}</p><div class="stack">${S.map(x => `<button class="btn" data-at="${+x.at}">${esc(day(x.at))}, ${x.cards.length} ${x.cards.length === 1 ? 'card' : 'cards'}</button>`).join('')}<button class="btn wh" id="kc">Close</button></div>`;
    $('sheet').hidden = false; $('kc').onclick = closeSlip; for (const b of $('slip').querySelectorAll('[data-at]')) b.onclick = () => { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Tap again to go back'; return; } b.disabled = true; bring(+b.dataset.at); };
  }
  /* the bar on the home screen: an update first, otherwise a backup that is overdue */
  function show() {
    const w = reg?.waiting, last = mem.get('saved', 0), n = cards.reduce((a, c) => a + c.qty, 0), due = n >= 10 && Date.now() - last > DAYS * DAY && Date.now() - mem.get('later', 0) > 7 * DAY;
    bar.hidden = !w && !due; if (w) { bar.innerHTML = '<b>New version ready</b><span>Tap to update. Your cards stay.</span>'; bar.onclick = async () => { bar.disabled = true; bar.innerHTML = '<b>Updating...</b><span>Saving a copy first</span>'; await snap('Before update'); asked = 1; (reg.waiting || w).postMessage('go'); setTimeout(() => location.reload(), 4000); }; }
    else if (due) { bar.innerHTML = `<b>Time for a backup</b><span>${last ? 'The last one is over a month old' : 'So your cards survive a lost phone'}</span>`; bar.onclick = () => { mem.set('later', Date.now()); bar.hidden = true; $('more').click(); }; }
  }
  async function start() {
    const v = +localStorage.ver || 0, S = await all(); if (cards.length && (v !== APP || !S.length || Date.now() - S[0].at > 7 * DAY)) await snap(v !== APP ? 'After update' : 'Weekly');
    if (v !== APP) { const first = !v && !cards.length; try { localStorage.ver = APP; } catch {} if (!first) xmasOnce(() => setTimeout(() => { if ($('toast').hidden) toast(NEWS); }, 1000)); } show();
    if (!('serviceWorker' in navigator)) return; const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) { asked = 0; location.reload(); } });
    try { reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); } catch { return; } const watch = w => w?.addEventListener('statechange', () => { if (w.state === 'installed' || w.state === 'activated') show(); }); watch(reg.installing); reg.addEventListener('updatefound', () => watch(reg.installing)); show();
    let t = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - t > 6e4) { t = Date.now(); reg.update().catch(() => {}); } });
  }
  return { start, list, all, snap, show, saved() { mem.set('saved', Date.now()); show(); } };
})();
