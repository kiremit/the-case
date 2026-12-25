'use strict';
const API = 'https://api.tcgdex.net/v2/en';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const money = n => n == null ? '' : '$' + n.toLocaleString('en-US', n >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const DAY = 864e5;

/* ---------- storage: everything stays on this phone ---------- */
let cards = [];
/* facts and photos live apart. iPhones kill a photo in memory as soon as its stored record is deleted or overwritten,
   so a photo is only written when it is new, and only deleted once Undo is over */
const PH = ['photo', 'thumb', 'raw'], stored = new WeakMap();
const openDb = new Promise((ok, no) => {
  const r = indexedDB.open('the-case', 2);
  r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('cards')) d.createObjectStore('cards', { keyPath: 'id' }); if (!d.objectStoreNames.contains('pics')) d.createObjectStore('pics'); };
  r.onblocked = () => toast('Close the app in other tabs, then open it again.');
  r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
  r.onerror = () => no(r.error);
});
async function tx(mode, fn) {
  const db = await openDb;
  return new Promise((ok, no) => {
    const t = db.transaction(['cards', 'pics'], mode), r = fn(t.objectStore('cards'), t.objectStore('pics'));
    t.oncomplete = () => ok(Array.isArray(r) ? r.map(x => x.result) : r?.result);
    t.onerror = t.onabort = () => no(t.error);
  });
}
const put = c => tx('readwrite', (s, p) => {
  const was = stored.get(c) || {}, now = {}, rec = { ...c };
  for (const f of PH) { delete rec[f]; now[f] = c[f]; if (c[f] !== was[f]) { if (c[f]) p.put(c[f], c.id + ':' + f); else p.delete(c.id + ':' + f); } }
  s.put(rec); return now;
}).then(() => { stored.set(c, Object.fromEntries(PH.map(f => [f, c[f]]))); }).catch(() => toast('Could not save. Your phone may be full.'));
const drop = id => tx('readwrite', (s, p) => { s.delete(id); for (const f of PH) p.delete(id + ':' + f); }).catch(() => {});
async function loadCards() {
  const [L, keys, pics] = await tx('readonly', (s, p) => [s.getAll(), p.getAllKeys(), p.getAll()]), M = new Map(keys.map((k, i) => [k, pics[i]])), gone = new Set(bin.all()), out = [];
  for (const c of L) {
    if (gone.has(c.id)) { await drop(c.id); continue; } const old = PH.filter(f => c[f]);
    /* cards from earlier versions carry their photos inside. Read them out in full and move them over */
    for (const f of old) { try { c[f] = new Blob([await c[f].arrayBuffer()], { type: c[f].type || 'image/jpeg' }); } catch { c[f] = undefined; } }
    for (const f of PH) if (!c[f] && M.has(c.id + ':' + f)) c[f] = M.get(c.id + ':' + f); if (old.length) await put(c); else stored.set(c, Object.fromEntries(PH.map(f => [f, c[f]]))); out.push(c);
  }
  bin.set([]); return out;
}
/* eaten cards wait here until Undo is over */
const bin = {
  all: () => { try { return JSON.parse(localStorage.bin || '[]'); } catch { return []; } }, set: a => { try { localStorage.bin = JSON.stringify(a); } catch {} },
  add(id) { bin.set([...bin.all(), id]); setTimeout(() => { if (bin.all().includes(id)) drop(id).then(() => bin.back(id)); }, 20000); }, back: id => bin.set(bin.all().filter(x => x !== id))
};

const urls = new Map();
function pic(c, big) {
  const k = c.id + (big ? 'b' : 't'), b = big ? c.photo : c.thumb;
  if (!b) return '';
  if (!urls.has(k)) urls.set(k, URL.createObjectURL(b));
  return urls.get(k);
}

/* ---------- prices ---------- */
const variants = p => Object.entries(p || {}).filter(([, v]) => v && typeof v === 'object');
const FIN = { normal: 'Regular', holofoil: 'Holo', holo: 'Holo', 'reverse-holofoil': 'Reverse holo', reverse: 'Reverse holo' };
const finName = k => FIN[k] || k.replace(/-/g, ' ').replace(/^./, x => x.toUpperCase());
const num = v => typeof v === 'number' && v > 0 ? v : null;
function market(c) {
  const v = c.prices?.[c.fin];
  return v ? num(v.marketPrice) ?? num(v.midPrice) ?? num(v.lowPrice) : null;
}
const price = c => c.own ?? market(c);

async function api(path, ms = 12000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(API + path, { signal: ctl.signal });
    if (!r.ok) throw Error(r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
const memo = new Map();
const once = p => {
  if (!memo.has(p)) memo.set(p, api(p).catch(e => { memo.delete(p); throw e; }));
  return memo.get(p);
};
function applyCard(c, d) {
  const pr = Object.fromEntries(variants(d.pricing?.tcgplayer));
  c.cid = d.id; c.name = d.name; c.no = String(d.localId ?? '');
  c.set = d.set?.name || ''; c.of = d.set?.cardCount?.official || 0; c.rar = d.rarity || ''; c.type = d.types?.[0] || d.category || '';
  c.prices = pr; c.at = Date.now();
  /* 1st Edition is rare and pricey, so it is only used when picked by hand */
  if (!pr[c.fin]) { const K = Object.keys(pr), std = K.filter(k => !/1st|first/i.test(k)), ok = std.length ? std : K; c.fin = ok.find(k => num(pr[k].marketPrice)) || ok[0] || ''; }
  fun.note(c); delete c.eu;
}
let fetching = false;
async function refresh(force) {
  if (fetching) return { n: 0, bad: 0 }; fetching = true; try { return await renew(force); } finally { fetching = false; }
}
/* the app often stays open for days: look for new prices when he comes back, not only at the start */
document.addEventListener('visibilitychange', () => { if (!document.hidden && navigator.onLine && $('sheet').hidden) refresh(); }); addEventListener('online', () => refresh());
/* how old the oldest price on the shelf is */
function priceAge() { const L = cards.filter(c => c.cid && c.at).map(c => c.at); if (!L.length) return ''; const h = (Date.now() - Math.min(...L)) / 36e5; return h < 1 ? 'just now' : h < 24 ? `${Math.floor(h)} h ago` : h < 48 ? 'yesterday' : `${Math.floor(h / 24)} days ago`; }
async function renew(force) {
  const old = cards.filter(c => c.cid && (force || Date.now() - (c.at || 0) > DAY));
  let n = 0, bad = 0;
  const work = async () => {
    for (let c; (c = old.shift());) {
      try {
        const d = await api('/cards/' + encodeURIComponent(c.cid));
        if (cards.includes(c)) { applyCard(c, d); await put(c); n++; }
      } catch { if (++bad > 3) old.length = 0; }
    }
  };
  await Promise.all([work(), work(), work()]);
  if (n) draw();
  return { n, bad };
}

/* ---------- the full card list, kept on the phone and renewed weekly ---------- */
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const words = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]s\b/g, '').split(/[^a-z0-9]+/).filter(Boolean);
const EXTRA = new Set('ex gx v vmax vstar vunion lv x break prime legend star mega m dark light shining radiant shiny team rocket delta species alolan galarian hisuian paldean'.split(' '));
const core = s => { const w = words(s), k = w.filter(x => !EXTRA.has(x) && x.length > 1); return (k.length ? k : w).join(' '); };
async function kept(path, ms) {
  let box, hit, at0 = 0;
  try { box = await caches.open('tcg-list'); hit = await box.match(path); at0 = +hit?.headers.get('x-at') || 0; } catch {}
  if (hit && Date.now() - at0 < 7 * DAY) return hit.json();
  try {
    const j = await api(path, ms);
    try { await box?.put(path, new Response(JSON.stringify(j), { headers: { 'x-at': String(Date.now()) } })); } catch {}
    return j;
  } catch (e) { if (hit) return hit.json(); throw e; }
}
let cat;
function catalog() {
  return cat ||= (async () => {
    const [list, sets, pocket] = await Promise.all([kept('/cards', 60000), kept('/sets', 30000), kept('/series/tcgp', 15000).catch(() => null)]);
    /* the phone game's cards don't exist on paper */
    const digital = new Set((pocket?.sets || []).map(x => x.id)), S = new Map(sets.map(x => [x.id, x]));
    const all = [], byName = new Map(), byNo = new Map(), byCore = new Map(), byId = new Map(), push = (m, k, v) => { const a = m.get(k); a ? a.push(v) : m.set(k, [v]); };
    for (const c of list) {
      const id = String(c.id), sid = id.slice(0, id.lastIndexOf('-')), st = S.get(sid);
      if (digital.has(sid) || /\/tcgp\//.test(c.image || '') || (!pocket && /^([AB]\d+[a-z]?|P-[AB])$/.test(sid))) continue;
      const o = { id, name: c.name, no: String(c.localId), set: st?.name || '', of: st?.cardCount?.official || 0, img: /^https:\/\/assets\.tcgdex\.net\//.test(c.image || '') ? c.image + '/low.webp' : '' };
      all.push(o); byId.set(id.toLowerCase(), o); push(byName, norm(o.name), o);
      for (const w of new Set(core(o.name).split(' '))) push(byCore, w, o);
      if (/^\d+$/.test(o.no) && o.of) push(byNo, +o.no + '/' + o.of, o);
    }
    const names = [...byName].filter(([k]) => k.length > 2).map(([k, v]) => ({ k, name: v[0].name }));
    /* bare names too, because suffix logos are rarely readable */
    const seen = new Set(names.map(n => n.k));
    for (const c of all) { const k = norm(core(c.name)); if (k.length > 2 && !seen.has(k)) { seen.add(k); names.push({ k, name: core(c.name) }); } }
    return { all, byName, byNo, byCore, byId, names };
  })().catch(e => { cat = null; throw e; });
}
const kin = (C, name) => { const w = core(name).split(' '); return (C.byCore.get(w[0]) || []).filter(c => { const k = core(c.name).split(' '); return w.every(x => k.includes(x)); }); };
function alike(a, b) {
  if (a === b) return 1;
  const n = a.length, m = b.length, top = Math.max(n, m); if (Math.abs(n - m) > top * .25) return 0;
  let p = Array.from({ length: m + 1 }, (_, i) => i);
  for (let i = 1; i <= n; i++) { const q = [i]; for (let j = 1; j <= m; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; }
  return 1 - p[m] / top;
}
/* The card's name is the biggest name near the top. "Evolves from X" is small and does not count. */
function bestNames(C, lines) {
  const found = new Map();
  for (const l of lines) for (let i = 0; i < l.length; i++) for (let n = 1; n <= 4 && i + n <= l.length; n++) {
    const part = l.slice(i, i + n), t = norm(part.map(w => w.text).join('')); if (t.length < 3 || /^\d+$/.test(t)) continue;
    const h = part.reduce((a, w) => a + w.h, 0) / n, before = l.slice(Math.max(0, i - 2), i).map(w => norm(w.text)).join(' ');
    const small = /fr[ao]m|evo|vol|ved|put|stage/.test(before) || /^(basic|stage\d?|evolves|from|put|card|the|on)$/.test(t);
    if (small) continue;
    for (const x of C.names) {
      if (t.length < 5 && t !== x.k) continue;
      const s = alike(t, x.k); if (s < .74) continue;
      const v = s + Math.min(h, .034) * 14 + Math.min(x.k.length, 12) * .01, o = found.get(x.k);
      if (!o || o.v < v) found.set(x.k, { v, s, h, k: x.k.length, name: x.name });
    }
  }
  return [...found.values()].sort((a, b) => b.v - a.v);
}

/* ---------- comparing the photo with catalog pictures ---------- */
/* step down in halves so small copies stay clean */
function smaller(src, w) { let c = src; while (c.width > w * 2) { const n = canvas(c.width >> 1, c.height >> 1); n.getContext('2d').drawImage(c, 0, 0, n.width, n.height); c = n; } const n = canvas(w, Math.round(src.height * w / src.width)); n.getContext('2d').drawImage(c, 0, 0, n.width, n.height); return n; }
const pics = new Map();
function picGrid(c) {
  if (!c.img) return null;
  if (!pics.has(c.img)) pics.set(c.img, (async () => {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000);
    try { const r = await fetch(c.img, { signal: ctl.signal }); if (!r.ok) throw 0; const u = URL.createObjectURL(await r.blob()), i = new Image(); i.src = u; try { await i.decode(); return refOf(toCv(i)); } finally { URL.revokeObjectURL(u); } }
    catch { pics.delete(c.img); return null; } finally { clearTimeout(t); }
  })());
  return pics.get(c.img);
}
function toCv(i) { const c = canvas(i.naturalWidth, i.naturalHeight); c.getContext('2d').drawImage(i, 0, 0); return c; }
/* a quick look at everything, then the best dozen are lined up exactly */
async function compare(sc, L, on) {
  const wide = Math.hypot(sc.quad[1][0] - sc.quad[0][0], sc.quad[1][1] - sc.quad[0][1]), P = pixels(sc.cv, Math.max(40, Math.round(sc.cv.width * 60 / wide))), q0 = sc.quad.map(p => p.map(v => v * P.k)), b0 = boxQuad(sc.box).map(p => p.map(v => v * P.k)), V = [];
  const view = q => V.push({ q, g: lookAt(P, q, new Float32Array(FN * 3)) });
  for (const z of [.9, .95, 1, 1.05, 1.1]) for (const x of [-.03, 0, .03]) for (const y of [-.03, 0, .03]) view(grow(q0, z, x, y));
  if (sc.sure < .6) for (const z of [.72, .8, .88, .96, 1.04]) for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) view(grow(b0, z, x * .045, y * .045));
  const todo = L.slice(0, 180), all = todo.length; let fails = 0, done = 0;
  const work = async () => {
    for (let c; (c = todo.shift());) {
      if (sc.job !== job) return;
      const g = await picGrid(c); on?.(++done / all);
      if (!g) { if (c.img && ++fails > 7 && fails === done) todo.length = 0; continue; }
      c.ref = g; c.saw = 1; let best = -1; for (const v of V) { const s = dot(g, v.g); if (s > best) { best = s; c.at = v.q; } } c.look = best;
    }
  };
  await Promise.all(Array.from({ length: 8 }, work));
  for (const c of L.filter(c => c.ref).sort((a, b) => b.look - a.look).slice(0, 12)) { const r = align(P, c.ref, [c.at]); c.look = r.v; c.quad = r.q.map(p => p.map(v => v / P.k)); if (sc.job !== job) return; }
  for (const c of L) { c.ref = null; }
}

/* "Name", "Name 12" or "Name 12/150" */
async function search(q) {
  const C = await catalog(), m = q.match(/(?:^|\s)#?([a-z]{0,4}\d+)(?:\s*\/\s*[a-z]{0,2}(\d+))?\s*$/i), no = m?.[1] || '', of = m?.[2] || '';
  let name = m ? q.slice(0, m.index).trim() : q.trim();
  if (!name && no && of) return (C.byNo.get(+no + '/' + +of) || []).slice();
  if (!name) name = q.trim();
  const n = norm(name); if (n.length < 2) return [];
  let L = C.all.filter(c => norm(c.name).includes(n) || norm(c.set).includes(n) && n.length > 4);
  if (!L.length) { const b = C.names.map(x => ({ x, s: alike(n, x.k) })).sort((a, b) => b.s - a.s)[0]; if (b?.s > .6) L = kin(C, b.x.name); }
  const hit = c => (no && (norm(c.no) === norm(no) || +c.no === +no) ? 2 : 0) + (of && c.of === +of ? 1 : 0);
  return L.map((c, i) => ({ c, i, h: hit(c), e: norm(c.name) === n ? 1 : 0 })).sort((a, b) => b.h - a.h || b.e - a.e || a.i - b.i).map(x => x.c);
}

/* ---------- reading the photo, on the phone ---------- */
let ocr;
const at = p => new URL(p, location.href).href;
function reader() {
  return ocr ||= (async () => {
    if (!self.Tesseract) await new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = 'lib/tesseract.min.js'; s.onload = ok; s.onerror = no; document.head.append(s);
    });
    return Tesseract.createWorker('eng', 1, { workerPath: at('lib/worker.min.js'), corePath: at('lib/tesseract-core-simd-lstm.wasm.js'), langPath: at('lib').replace(/\/$/, ''), workerBlobURL: false });
  })().catch(e => { ocr = null; throw e; });
}
/* a strip of the card, enlarged, gray, contrast stretched */
function strip(src, x, y, w, h, outW, inv) {
  const c = document.createElement('canvas'), k = outW / (w * src.width);
  c.width = outW; c.height = Math.round(h * src.height * k);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, x * src.width, y * src.height, w * src.width, h * src.height, 0, 0, c.width, c.height);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data, hist = new Uint32Array(256);
  /* white letters are bright in every color, a rainbow shine never is: the darkest color channel hides the shine */
  for (let i = 0; i < d.length; i += 4) hist[d[i] = inv ? Math.min(d[i], d[i + 1], d[i + 2]) : (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8]++;
  const cut = d.length / 4 * .02; let lo = 0, hi = 255, a = 0;
  while (lo < 254 && (a += hist[lo]) < cut) lo++;
  a = 0; while (hi > lo + 1 && (a += hist[hi]) < cut) hi--;
  for (let i = 0; i < d.length; i += 4) {
    let v = Math.max(0, Math.min(255, (d[i] - lo) * 255 / (hi - lo)));
    if (inv) v = 255 - v;
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  g.putImageData(im, 0, 0);
  return c;
}
/* white letters on a dark card? Then those are tried first */
function isDark(cv, x, y, w, h) {
  const c = canvas(60, 12); c.getContext('2d').drawImage(cv, x * cv.width, y * cv.height, w * cv.width, h * cv.height, 0, 0, 60, 12); const d = c.getContext('2d').getImageData(0, 0, 60, 12).data, L = [];
  for (let i = 0; i < d.length; i += 4) L.push(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11); L.sort((a, b) => a - b); const lo = L[14], mid = L[360], hi = L[705]; return mid - lo < hi - mid;
}
async function readNames(sc, C) {
  const w = await reader(), seen = new Map(); let best = [];
  /* the title bar of the straightened card, cleaned down to its letters. A softer copy hides screen stripes and print dots */
  const plan = [[0, .02, .115, 22, '6'], [0, 0, .17, 22, '11'], [330, .02, .115, 10, '6'], [330, 0, .17, 10, '11'], [0, 0, .17, 0, '3'], [330, .02, .115, 22, '7'], [0, 0, .17, 0, '11'], [420, 0, .2, 0, '6']];
  const white = [[0, .02, .115, 22, '6', 1], [0, 0, .17, 22, '11', 1], [0, .02, .115, 34, '6', 1], [330, 0, .17, 14, '11', 1], [0, 0, .17, 0, '6', 1], [330, .02, .115, 26, '7', 1]], both = [];
  sc.dark = isDark(shot, .12, .03, .6, .06); const [A, B] = sc.dark ? [white, plan] : [plan, white]; both.push(...A.slice(0, 3)); for (let i = 0; i < 8; i++) for (const x of [B[i], A[i + 3]]) if (x) both.push(x);
  for (const [soft, top, part, bias, psm, inv] of both) {
    const flat = sc['f' + soft] ||= flatten(sc.cv, sc.quad, 1000, soft), cv = bias ? letters(flat, .1, top, .74, part, { bias, inv }) : strip(flat, .1, top, .74, part, 1100, inv), k = bias ? 1 / flat.height : part / cv.height;
    await w.setParameters({ tessedit_pageseg_mode: psm, tessedit_char_whitelist: '' });
    const { data } = await w.recognize(cv, {}, { blocks: true, text: false });
    if (sc.job !== job) return best;
    const lines = (data.blocks || []).flatMap(q => q.paragraphs).flatMap(q => q.lines).map(l => l.words.flatMap(x => x.text.split(/[^\p{L}\p{N}'’é-]+/u).filter(Boolean).map(text => ({ text, h: (x.bbox.y1 - x.bbox.y0) * k }))));
    const got = bestNames(C, lines); if (got[0]) seen.set(got[0].name, (seen.get(got[0].name) || 0) + 1);
    best = best.concat(got).sort((p, q) => q.v - p.v); for (const n of best) n.votes = seen.get(n.name) || 0;
    if (best[0]?.s > .86 && best[0].h > .022 && best[0].k > 4) break;
    if (best[0]?.votes > 1 && best[0].s > .8 && best[0].h > .022 && best[0].k > 5) break;
  }
  return best;
}
/* "012/150", or a promo code such as SVP 013, SWSH045 or SM60 */
const PROMO = { SVP: ['svp', ''], MEP: ['mep', ''], SWSH: ['swshp', 'SWSH'], SM: ['smp', 'SM'], XY: ['xyp', 'XY'], BW: ['bwp', 'BW'], HGSS: ['hgssp', 'HGSS'], DP: ['dpp', 'DP'] };
function codes(C, t) {
  const out = [], add = c => { if (c && !out.includes(c)) out.push(c); };
  const digits = x => x.replace(/[OQD]/g, '0').replace(/[IL|]/g, '1').replace(/S/g, '5').replace(/B/g, '8');
  for (const m of t.matchAll(/([\dOQILSB|]{1,3})\s*[\/]\s*([\dOQILSB|]{2,3})(?![\dA-Z])/g)) { const a = digits(m[1]), b = digits(m[2]); if (/^\d+$/.test(a + b)) for (const c of C.byNo.get(+a + '/' + +b) || []) add(c); }
  for (const m of t.matchAll(/(S?[VY]P|[MN]EP|SWSH|SM|XY|BW|HGSS|DP)\W{0,3}(?:E?N)?\W{0,3}([\dOQILSB|]{2,3})(?![\d\/])/g)) {
    const p = PROMO[m[1].replace(/^S?[VY]P$/, 'SVP').replace(/^[MN]EP$/, 'MEP')], n = digits(m[2]); if (!p || !/^\d+$/.test(n)) continue;
    for (const x of [n, n.padStart(3, '0'), n.padStart(2, '0'), String(+n)]) add(C.byId.get((p[0] + '-' + p[1] + x).toLowerCase()));
  }
  return out;
}
async function readNumbers(sc, C, want) {
  const w = await reader(), out = [], ALL = '', NUM = '0123456789/';
  /* bottom left on newer cards, bottom right on older ones. Only codes that exist count */
  const ways = [[.03, 0, '6', ALL, 0], [.6, 0, '6', NUM, 0], [.6, 28, '11', NUM, 0], [.03, 16, '6', ALL, 0], [.6, 28, '6', NUM, 0], [.03, 0, '6', NUM, 700], [.6, 0, '6', NUM, 700], [.03, 28, '11', NUM, 0], [.03, 28, '6', NUM, 0], [.03, 34, '6', NUM, 0, .37, 2000, .935], [.1, 40, '6', NUM, 0, .12]], white = [[.03, 0, '6', ALL, 0, 1], [.03, 22, '6', ALL, 0, 1], [.6, 22, '6', NUM, 0, 1], [.03, 34, '6', NUM, 0, 1], [.03, 28, '11', NUM, 0, 1], [.6, 34, '11', NUM, 0, 1]].map(([x, b, p, c, s]) => [x, b, p, c, s, .37, 1500, .925, 1]);
  const dark = isDark(shot, .05, .93, .4, .045);
  for (const [x, bias, psm, chars, soft, wd = .37, W = 1500, y = .925, inv = 0] of dark ? [...white, ...ways] : [...ways.slice(0, 7), ...white.slice(0, 4), ...ways.slice(7)]) {
    const flat = sc['n' + soft + W] ||= flatten(sc.cv, sc.quad, W, soft), cv = bias ? letters(flat, x, y, wd, .066, { bias, lo: .006, hi: .026, scale: 1.6, inv }) : strip(flat, x, y, wd, .066, 1400, inv);
    await w.setParameters({ tessedit_pageseg_mode: psm, tessedit_char_whitelist: chars });
    const t = (await w.recognize(cv)).data.text.toUpperCase(); if (sc.job !== job) return out;
    for (const c of codes(C, t)) if (!out.includes(c)) out.push(c);
    /* the badge in front of a promo number is hard to read, but the name is known: "009" is enough */
    if (want && x < .2) for (const m of t.matchAll(/(\d{3})(?![\d\/])/g)) for (const id of want) if (/^(svp|mep)-/.test(id) && id.endsWith('-' + m[1])) { const c = C.byId.get(id); if (!out.includes(c)) out.push(c); }
    if (out.some(c => !want || want.has(c.id))) break;
  }
  return out;
}

/* ---------- camera ---------- */
let stream = null, added = 0, job = 0, shot = null, camOn = false;
async function openCam() {
  added = 0; $('cn').textContent = ''; $('cam').hidden = false; camOn = true;
  document.body.style.overflow = 'hidden';
  reader().catch(() => {}); catalog().catch(() => {});
  await startCam();
}
async function startCam() {
  $('ct').textContent = FIT; lastTip = ''; clearInterval(eyeT); eyeT = setInterval(look, 450);
  if (stream?.active) { $('vid').play().catch(() => {}); return; }
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } });
    if (!camOn) { s.getTracks().forEach(t => t.stop()); return; }
    stream = s; $('vid').srcObject = s; await $('vid').play(); let cap = lens().getCapabilities?.(); if (cap && !cap.torch) { await new Promise(r => setTimeout(r, 350)); cap = lens()?.getCapabilities?.(); } if (stream !== s) return;
    canLit = !!cap?.torch; if (lit && !(canLit && await setLit(true))) lit = false; drawLit();
  } catch { $('ct').textContent = 'No camera access. Tap the round button to take a photo instead.'; }
}
function stopCam() { stream?.getTracks().forEach(t => t.stop()); stream = null; $('vid').srcObject = null; clearInterval(eyeT); $('lit').hidden = true; }
function closeCam() { camOn = false; lit = false; stopCam(); $('cam').hidden = true; document.body.style.overflow = ''; draw(); trade.back(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) stopCam(); else if (camOn && $('sheet').hidden) startCam(); });

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
/* the phone's light. Safari has it since iOS 17.5 but reports its state wrongly, so the app keeps track itself */
let lit = false, canLit = false, busy = false, eyeT = 0, seenN = 0, lastTip = '';
const lens = () => stream?.getVideoTracks()[0];
function drawLit() { const b = $('lit'); b.hidden = !stream; b.setAttribute('aria-pressed', lit); b.lastElementChild.textContent = !canLit ? 'Flash' : lit ? 'Light on' : 'Light'; }
async function setLit(on) { try { await lens().applyConstraints({ advanced: [{ torch: on }] }); return true; } catch { return false; } }
async function tapLit() {
  if (!stream || busy) return;
  /* no light in here: the iPhone's own camera has a flash */
  if (!canLit) { $('file').setAttribute('capture', 'environment'); $('file').click(); return; }
  const on = !lit; if (await setLit(on)) lit = on; else canLit = lit = false; lastTip = ''; drawLit(); look();
}
/* where the frame is, in the pixels of the video */
function spotOf(v) { const f = $('fr').getBoundingClientRect(), b = v.getBoundingClientRect(), k = Math.max(b.width / v.videoWidth, b.height / v.videoHeight), ox = (v.videoWidth - b.width / k) / 2, oy = (v.videoHeight - b.height / k) / 2; return { x: ox + (f.left - b.left) / k, y: oy + (f.top - b.top) / k, w: f.width / k, h: f.height / k }; }
/* a small look at the picture: how bright are the brightest parts, and is there a white shiny spot? */
const eyeCv = canvas(130, 182);
function light(src, a) {
  const g = eyeCv.getContext('2d', { willReadFrequently: true }); g.drawImage(src, a.x, a.y, a.w, a.h, 0, 0, 130, 182); const d = g.getImageData(0, 0, 130, 182).data, L = []; let hot = 0;
  for (let i = 0; i < d.length; i += 4) { L.push(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11); if (Math.min(d[i], d[i + 1], d[i + 2]) > 249) hot++; } L.sort((p, q) => p - q);
  return { top: L[L.length * .99 | 0], mid: L[L.length >> 1], hot: hot / L.length };
}
const FIT = 'Fit the card in the frame';
function look() {
  const v = $('vid'); if (!stream?.active || !v.videoWidth || !$('sheet').hidden || busy || v.paused) return;
  const e = light(v, spotOf(v)), tip = e.top < 92 ? (lit ? 'Still dark. Go closer to a lamp.' : canLit ? 'Too dark. Tap Light.' : 'Too dark. Tap Flash.') : e.hot > .012 && e.hot < .3 && e.mid < 190 ? 'Shiny spot. Tilt the card a little.' : FIT;
  /* only after it was seen twice, so the text does not flicker */
  if (tip === lastTip) seenN++; else { lastTip = tip; seenN = 1; }
  if (seenN >= 2) { if ($('ct').textContent !== tip) $('ct').textContent = tip; $('lit').classList.toggle('ask', !lit && e.top < 92); }
}
/* how crisp a picture is, minus shiny spots */
function crisp(c) {
  const w = 300, h = Math.round(c.height * w / c.width), t = canvas(w, h), g = t.getContext('2d', { willReadFrequently: true }), W = Math.min(c.width, 900), H = W * h / w; let s = 0, n = 0, hot = 0;
  g.drawImage(c, (c.width - W) / 2, c.height * .08, W, H, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data;
  for (let y = 1; y < h - 1; y += 2) for (let x = 1; x < w - 1; x += 2) { const i = (y * w + x) * 4 + 1, q = 4 * d[i] - d[i - 4] - d[i + 4] - d[i - w * 4] - d[i + w * 4]; s += q * q; n++; if (Math.min(d[i - 1], d[i], d[i + 1]) > 249) hot++; }
  return s / n * (1 - Math.min(.8, hot / n * 4));
}
async function snap() {
  const v = $('vid'); if (busy) return;
  if (!stream?.active || !v.videoWidth) { $('file').setAttribute('capture', 'environment'); $('file').click(); return; }
  busy = true;
  try {
    const { x, y, w, h } = spotOf(v), m = w * .1, X = Math.max(0, x - m), Y = Math.max(0, y - m), W = Math.min(v.videoWidth, x + w + m) - X, H = Math.min(v.videoHeight, y + h + m) - Y, q = Math.min(1, 1900 / W); let best = null, s = -1;
    /* four pictures in a third of a second, the sharpest one wins */
    for (let i = 0; i < 4; i++) {
      if (i) await new Promise(r => setTimeout(r, 85)); if (!stream?.active || !camOn) break;
      const c = canvas(Math.round(W * q), Math.round(H * q)); c.getContext('2d').drawImage(v, X, Y, W, H, 0, 0, c.width, c.height); const z = crisp(c); if (z > s) { s = z; if (best) best.width = 0; best = c; } else c.width = 0;
    }
    if (!best || !camOn) return; v.pause(); found({ cv: best, box: { x: (x - X) * q, y: (y - Y) * q, w: w * q, h: h * q } });
  } finally { busy = false; }
}
$('file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const u = URL.createObjectURL(f), i = new Image(); i.src = u;
  try { await i.decode(); } catch { URL.revokeObjectURL(u); toast('That photo could not be opened.'); return; }
  const r = 63 / 88, q = Math.min(1, 2400 / Math.max(i.naturalWidth, i.naturalHeight)), c = canvas(Math.round(i.naturalWidth * q), Math.round(i.naturalHeight * q)), w = Math.min(c.width, c.height * r), h = w / r;
  c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  URL.revokeObjectURL(u); found({ cv: c, box: { x: (c.width - w) / 2, y: (c.height - h) / 2, w, h } });
};

/* ---------- result slip ---------- */
const toBlob = (src, w, q) => new Promise(ok => {
  const c = canvas(w, Math.round(w * 88 / 63)), g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, c.width, c.height); c.toBlob(ok, 'image/jpeg', q);
});
function tint(src) {
  const c = canvas(12, 12), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(src, src.width * .12, src.height * .14, src.width * .76, src.height * .36, 0, 0, 12, 12);
  const d = g.getImageData(0, 0, 12, 12).data; let x = 0, y = 0, s = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), df = mx - Math.min(r, gg, b);
    if (!df) continue;
    const h = (mx === r ? ((gg - b) / df + 6) % 6 : mx === gg ? (b - r) / df + 2 : (r - gg) / df + 4) * Math.PI / 3;
    x += Math.cos(h) * df; y += Math.sin(h) * df; s += df;
  }
  const sat = s / 144;
  return sat < 14 ? null : Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) % 360);
}
let hits = [], shotUrl = '', relink = null;
function slip(title, note, q) {
  const u = shotUrl || (relink ? pic(relink) : '');
  $('slip').innerHTML = `<div class="shot">${u ? `<button class="cd" id="fixc" aria-label="Fix the crop"><img src="${u}" alt=""></button>` : ''}<div><h2 id="st">${esc(title)}</h2><p id="sn" role="status">${esc(note)}</p>${shot && scan && u ? '<button class="fix" id="fixt">Fix crop</button>' : ''}</div></div><div id="hits"></div><form class="sf" id="sf"><input id="sq" placeholder="Name, or name and number" aria-label="Search card name" autocomplete="off" autocapitalize="words" value="${esc(q || '')}"><button class="btn">Search</button></form><div class="stack">${relink || trade.want ? '' : '<button class="btn wh" id="plain">Save without a price match</button>'}<button class="btn wh" id="again">${relink || !shot ? 'Cancel' : 'Take the photo again'}</button></div>`;
  $('sheet').hidden = false;
  for (const i of ['fixc', 'fixt']) if ($(i)) $(i).onclick = () => { if (shot && scan) cropper(scan.cv, scan.used || scan.quad, async q => { scan.used = scan.quad = q; scan.sure = 1; scan.hand = true; for (const k of Object.keys(scan)) if (/^[fn]\d+$/.test(k)) delete scan[k]; found(scan, true); }); };
  $('sf').onsubmit = e => { e.preventDefault(); $('sq').blur(); lookup($('sq').value); };
  $('again').onclick = closeSlip;
  if ($('plain')) $('plain').onclick = () => { const n = $('sq').value.trim(); if (!n) { $('sn').textContent = 'Type a name for this card first.'; $('sq').focus(); return; } add({ name: n }); };
}
function closeSlip() {
  job++; $('sheet').hidden = true; if (shotUrl) URL.revokeObjectURL(shotUrl); shotUrl = ''; shot = null; scan = null; relink = null;
  if (camOn) startCam();
}
const tell = (t, n) => { $('st').textContent = t; $('sn').textContent = n; };
let shown = 0, bestOne = false;
function show(list, best) { hits = list; shown = 0; bestOne = best; $('hits').innerHTML = ''; more(); }
function more() {
  const me = job, from = shown, part = hits.slice(from, from + 8); shown += part.length;
  $('hits').querySelector('.more')?.remove();
  $('hits').insertAdjacentHTML('beforeend', part.map((h, j) => { const i = from + j; return `<button class="hit${bestOne && !i ? ' best' : ''}" data-i="${i}"><span class="th">${h.img ? `<img src="${esc(h.img)}" alt="" loading="lazy">` : ''}</span><span class="nm"><b>${esc(h.name)}</b><small>${esc([h.set, h.no + (h.of ? '/' + h.of : '')].filter(Boolean).join(', '))}</small></span><span class="p" id="p${i}"></span></button>`; }).join('') + (shown < hits.length ? `<button class="more">Show more (${hits.length - shown})</button>` : ''));
  part.forEach((h, j) => once('/cards/' + encodeURIComponent(h.id)).then(d => {
    if (me !== job) return;
    const c = { fin: '' }; applyCard(c, d); const e = $('p' + (from + j)); if (e) e.textContent = money(market(c));
  }).catch(() => {}));
}
$('slip').addEventListener('click', e => { if (e.target.closest('.more')) return more(); const b = e.target.closest('.hit'); if (b) choose(hits[+b.dataset.i]); });

let scan = null;
async function found(sc, kept) {
  const me = sc.job = ++job; relink = null; scan = sc;
  if (!kept) { const f = findCard(sc.cv, sc.box); sc.quad = f.quad; sc.sure = f.sure; } const plainShot = flatten(sc.cv, sc.quad, 900); sc.dim = light(plainShot, { x: 0, y: 0, w: plainShot.width, h: plainShot.height }).top; shot = polish(plainShot);
  const eye = light(shot, { x: 0, y: 0, w: shot.width, h: shot.height }), spotShot = eye.hot > .012 && eye.hot < .3, dimShot = sc.dim < 66;
  const b = await toBlob(shot, 240, .8); if (me !== job) return;
  if (shotUrl) URL.revokeObjectURL(shotUrl); shotUrl = URL.createObjectURL(b); slip('Reading the card', 'This takes a few seconds.');
  let C;
  try { C = await catalog(); } catch { if (me === job) tell('No connection', 'The card list could not be loaded. Try again when you are online.'); return; }
  const lost = () => { if (me === job) tell('Which card is it?', dimShot ? 'The photo is too dark. Turn on the light and try again, or search below.' : spotShot ? 'A shiny spot hides part of the card. Tilt it a little and try again, or search below.' : 'Not sure from this photo. Hold the whole card in the frame, or search below.'); };
  let names, nums, L; const ids = new Set();
  try {
    names = await readNames(sc, C); if (me !== job) return;
    const top = names.filter(n => n.v > names[0].v - .16).slice(0, 3);
    L = top.flatMap(n => kin(C, n.name)).filter(c => !ids.has(c.id) && ids.add(c.id));
    if (top[0]?.s > .86) tell('Looks like ' + top[0].name, 'Finding the right one.');
    nums = await readNumbers(sc, C, L.length ? ids : null); if (me !== job) return;
    if (!nums.some(c => ids.has(c.id)) && (!L.length || names[0].s < .9 || names[0].k < 5)) L = L.concat(nums.filter(c => !ids.has(c.id)));
    nums = new Set(nums.map(c => c.id));
    L.sort((a, b) => nums.has(b.id) - nums.has(a.id));
  } catch { lost(); return; }
  if (!L.length) return lost();
  for (const c of L) { c.look = c.saw = 0; c.quad = c.ref = null; }
  await compare(sc, L, p => { if (me === job) $('sn').textContent = `Comparing pictures, ${Math.round(p * 100)}%`; });
  if (me !== job || $('sq').value) return;
  const n0 = names[0], named = n0 && n0.h > .022 && n0.k > 4 && (n0.s > .88 || n0.votes > 1 && n0.s > .8), both = c => nums.has(c.id) && ids.has(c.id), eyes = Math.max(...L.map(c => c.look));
  /* a guess needs proof: a clear name, a real code, or a picture that fits */
  if (!named && eyes < .62 && !L.some(both)) return lost();
  /* some promos have no catalog picture. If nothing fits, those come first */
  const blind = eyes < .6, exact = norm(n0?.name), age = c => /^(sv|me)/.test(c.id) ? .16 : /^swsh/.test(c.id) ? .08 : /^(sm|xy)/.test(c.id) ? .04 : 0;
  /* a printed number that was read beats a twin with the same picture. When pictures do not help, newer cards with exactly this name come first */
  const score = c => c.look * (blind ? .5 : 1) + (both(c) ? .6 + (c.saw ? 0 : .5) : nums.has(c.id) ? .15 : 0) + (blind ? (c.img ? 0 : .3) + age(c) + (norm(c.name) === exact ? .3 : 0) : 0);
  L.sort((a, b) => score(b) - score(a));
  const a = L[0], gap = L[1] ? score(a) - score(L[1]) : 1, sure = both(a) && gap > .05 || a.look > .7 && gap > .05;
  tell(sure ? 'Is this it?' : 'Which one is it?', sure ? 'Tap the right card to add it.' : 'Compare the number at the bottom of your card.'); show(L, sure);
}
async function lookup(q) {
  const me = ++job; q = q.trim(); if (!q) return;
  tell('Searching', q); $('hits').innerHTML = '';
  try {
    const L = await search(q); if (me !== job) return;
    tell(L.length ? 'Which one is it?' : 'Nothing found', L.length ? `${L.length} ${L.length === 1 ? 'card' : 'cards'}. Add the card number to narrow it down.` : 'Check the spelling, or try just part of the name.');
    show(L);
  } catch { if (me === job) tell('No connection', 'The card list could not be reached. Try again in a moment.'); }
}
async function choose(h) {
  if (!h) return;
  const me = ++job, d = await once('/cards/' + encodeURIComponent(h.id)).catch(() => null);
  if (me !== job) return;
  if (trade.want) { if (!d) { tell('No connection', 'Try again in a moment.'); return; } shot = null; trade.take(d, h.img); return; }
  if (relink) {
    const c = relink;
    if (!d) { tell('No connection', 'Try again in a moment.'); return; }
    c.fin = ''; c.own = null; applyCard(c, d); await put(c); closeSlip(); draw(); openView(c.id); return;
  }
  if (shot && scan && !scan.hand && h.quad && h.look > .72) { shot = polish(flatten(scan.cv, h.quad, 900)); scan.used = h.quad; }
  if (d) add(null, d);
  else add({ cid: h.id, name: h.name, no: String(h.no), set: h.set, of: h.of });
}
let adding = false;
async function add(base, d) {
  if (adding) return; adding = true;
  try {
    const c = { id: crypto.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2), name: '', no: '', set: '', of: 0, rar: '', fin: '', prices: {}, own: null, qty: 1, added: Date.now(), at: 0, hue: null, ...base };
    if (d) applyCard(c, d);
    const dup = c.cid && cards.find(x => x.cid === c.cid), before = cards.reduce((a, x) => a + x.qty, 0), it = dup || c;
    let note;
    if (dup) {
      dup.qty++; await put(dup);
      note = [`${dup.name}: now ${dup.qty} copies`, 'Undo', () => { dup.qty--; put(dup); draw(); }];
    } else {
      if (shot) { c.hue = tint(shot); [c.photo, c.thumb] = await Promise.all([toBlob(shot, 900, .85), toBlob(shot, 330, .8)]); }
      c.first = price(c); c.flat = 1; if (shot && scan) { c.raw = await packRaw(scan.cv); c.quad = (scan.used || scan.quad).map(p => [p[0] / scan.cv.width, p[1] / scan.cv.width]); } await put(c); cards.push(c); fresh.add(c.id);
      note = [`${c.name} added`, 'Undo', () => { cards = cards.filter(x => x !== c); drop(c.id); draw(); }];
    }
    navigator.storage?.persist?.().catch(() => {});
    if (camOn) $('cn').textContent = ++added + ' added';
    closeSlip(); draw();
    show3(it, { copies: it.qty, before, after: before + 1 }).then(() => pal.grown()).then(() => { toast(...note); scene.hop(); });
  } finally { adding = false; }
}

/* ---------- the shelves ---------- */
let list = [];
const fresh = new Set();
function draw() {
  const q = norm($('q').value), s = $('so').value, cmp = (a, b) => String(a || '').localeCompare(String(b || ''), 'en', { numeric: true });
  const n = cards.reduce((a, c) => a + c.qty, 0), v = cards.reduce((a, c) => a + c.qty * (price(c) || 0), 0);
  $('cnt').textContent = `${n.toLocaleString('en-US')} ${n === 1 ? 'card' : 'cards'}`; $('lvl').textContent = Math.floor(n / 10) + 1; $('xp').innerHTML = Array.from({ length: 10 }, (_, i) => `<i${i < n % 10 ? ' class="on"' : ''}></i>`).join(''); $('xp').setAttribute('aria-label', `${10 - n % 10} more cards to the next level`); rollSum(v);
  $('find').hidden = !cards.length && !q; $('trio').hidden = !cards.length;
  list = cards.filter(c => !q || norm(c.name + c.set + c.no).includes(q)).sort({ new: (a, b) => b.added - a.added, val: (a, b) => (price(b) || 0) - (price(a) || 0), name: (a, b) => cmp(a.name, b.name), set: (a, b) => cmp(a.set, b.set) || cmp(a.no, b.no) }[s]);
  const top = new Set(cards.filter(c => price(c) >= 5).sort((a, b) => price(b) - price(a)).slice(0, Math.max(1, Math.ceil(cards.length / 8))));
  const w = innerWidth, per = w < 560 ? 3 : w < 860 ? 5 : 7; $('main').style.setProperty('--n', per);
  let h = '';
  if (!cards.length) h = '<div class="empty"><h2 class="go">Insert first card</h2><p>Tap Scan card and hold a card in the frame. Every 10 cards you go up a level.</p></div>';
  else if (!list.length) h = '<div class="empty"><h2>Not in here</h2><p>No card here matches that.</p></div>';
  const rows = Math.max(Math.ceil(list.length / per), cards.length ? 1 : 2);
  if (list.length || !cards.length) for (let r = 0; r < rows; r++) {
    const L = list.slice(r * per, r * per + per);
    h += `<section class="shelf"><div class="row">${L.map(c => { const u = pic(c); return `<button class="cd${u ? '' : ' txt'}${top.has(c) ? ' top' : ''}${fresh.has(c.id) ? ' new' : ''}" data-id="${esc(c.id)}" aria-label="${esc(c.name)}">${u ? `<img src="${u}" alt="" loading="lazy">` : esc(c.name)}</button>`; }).join('')}${L.length ? '' : '<span class="gap"></span>'.repeat(per)}</div><div class="rail">${L.map(c => { const p = price(c); return `<span class="tag${top.has(c) ? ' up' : ''}"><i>${c.qty > 1 ? 'x' + c.qty : esc(c.no)}</i><b>${p == null ? '?' : p >= 100 ? '$' + Math.round(p).toLocaleString('en-US') : money(p)}</b></span>`; }).join('')}</div></section>`;
  }
  $('main').innerHTML = h; extras.note(v, n); if (cards.length) fun.check();
  if ($('cam').hidden) fresh.clear();
}
$('main').onclick = e => {
  const b = e.target.closest('[data-id]'); if (!b) return; const a = b.getBoundingClientRect(); openView(b.dataset.id); const l = $('strip').children[cur]?.querySelector('.live'); if (!l?.animate || still.matches) return;
  /* the card flies out of the shelf */
  const q = l.getBoundingClientRect(); l.animate([{ transform: `translate(${a.left + a.width / 2 - q.left - q.width / 2}px,${a.top + a.height / 2 - q.top - q.height / 2}px) scale(${a.width / q.width})` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.85,.25,1.08)' }); for (const x of $('strip').children[cur].querySelectorAll('.pr,.info')) x.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 90, fill: 'backwards', easing: 'ease-out' });
};
/* the total counts up or down when it changes */
let sumNow = null; function rollSum(v) { const e = $('sum'), a = sumNow, me = rollSum.n = (rollSum.n || 0) + 1, show = x => { e.textContent = x ? money(x) : '$0'; }; sumNow = v; if (a == null || Math.abs(a - v) < .01 || still.matches || scrollY > 300) return show(v); const t0 = performance.now(); (function f(t) { if (me !== rollSum.n) return; const k = Math.max(0, Math.min(1, (t - t0) / 700)); show(a + (v - a) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(f); })(t0); }
$('q').oninput = draw; $('so').onchange = () => { draw(); try { localStorage.sort = $('so').value; } catch {} };
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; draw(); } });

/* ---------- one big card ---------- */
let vl = [], cur = -1, scrollY0 = 0;
const page = c => {
  const p = price(c), t = p == null ? 'No price' : money(p), u = pic(c, 1), V = Object.keys(c.prices || {}), v = c.prices?.[c.fin];
  const line = (a, b) => `<div class="ln"><span>${a}</span>${b}</div>`;
  return `<div class="pr" style="--fs:${Math.round(100 / (t.length * .42) * 10) / 10}vw">${t}</div><div class="live"><div class="cd${u ? '' : ' txt'}">${u ? `<img src="${u}" alt="Photo of ${esc(c.name)}">` : esc(c.name)}<i class="foil"></i><i class="glare"></i></div><div class="rev">${rear(c)}</div></div>
  <div class="info"><div class="mate"><b></b><canvas width="76" height="56"></canvas></div><h2>${esc(c.name)}</h2><p>${esc([c.set, c.no && c.no + (c.of ? '/' + c.of : ''), c.rar].filter(Boolean).join(', ') || 'Not matched to a card yet')}</p>
  ${line('Copies', '<span class="st"><button data-a="less" aria-label="One less">&minus;</button><b>' + c.qty + '</b><button data-a="more" aria-label="One more">+</button></span>')}
  ${V.length > 1 ? line('Finish', `<select data-a="fin" aria-label="Finish">${V.map(k => `<option value="${esc(k)}"${k === c.fin ? ' selected' : ''}>${esc(finName(k))}</option>`).join('')}</select>`) : ''}
  ${v && num(market(c)) && c.own != null ? line('Market price', `<b>${money(market(c))}</b>`) : ''}
  ${line('Your own price', `<input data-a="own" inputmode="decimal" placeholder="$" aria-label="Your own price" value="${c.own ?? ''}">`)}
  ${fun.cardGraph(c)}
  <div class="ln"><button data-a="link" style="min-height:48px;text-decoration:underline">${c.cid ? 'Wrong card?' : 'Find its price'}</button>${c.photo ? '<button data-a="crop" style="min-height:48px;text-decoration:underline">Fix crop</button>' : ''}${pal.id() === 'chonk' ? '<button data-a="rm" style="min-height:48px;text-decoration:underline">Remove</button>' : ''}<button data-a="del" style="min-height:48px;text-decoration:underline">${pal.id() === 'chonk' ? 'Feed ' + (pal.now() ? esc(pal.name()) : 'the egg') + ' (card stays)' : pal.now() ? 'Feed to ' + esc(pal.name()) + ' (deletes ' + (c.qty > 1 ? '1 copy' : 'card') + ')' : 'Remove'}</button></div>
  ${c.at ? `<p style="margin-top:10px;font-size:14px">TCGplayer price via TCGdex, checked ${new Date(c.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>` : ''}</div>`;
};
function openView(id) {
  vl = list.slice(); const i = Math.max(0, vl.findIndex(c => c.id === id)); if (!vl.length) return;
  scrollY0 = scrollY; $('strip').innerHTML = vl.map((c, k) => `<section class="pg" data-k="${k}"></section>`).join('');
  $('view').hidden = false; document.body.style.overflow = 'hidden'; cur = -1;
  $('strip').scrollLeft = i * $('strip').clientWidth; focusPg(i);
}
function focusPg(i) {
  if (i === cur || !vl[i]) return; cur = i;
  for (const p of $('strip').children) {
    const k = +p.dataset.k, on = Math.abs(k - i) < 2;
    if (on && !p.firstChild) p.innerHTML = page(vl[k]); else if (!on && p.firstChild) p.innerHTML = '';
  }
  const h = vl[i].hue, s = $('view').style;
  s.backgroundColor = h == null ? '#d5d3cc' : `hsl(${h} 78% 68%)`;
  s.setProperty('--ink', h == null ? '#161616' : `hsl(${h} 60% 9%)`); s.setProperty('--deep', h == null ? '#8d8a80' : `hsl(${h} 62% 44%)`);
  $('vn').textContent = `${i + 1} of ${vl.length}`; fun.paintCard($('strip').children[i], vl[i]);
}
$('strip').addEventListener('scroll', () => focusPg(Math.round($('strip').scrollLeft / $('strip').clientWidth)), { passive: true });
function closeView() { $('view').hidden = true; $('strip').innerHTML = ''; document.body.style.overflow = ''; draw(); scrollTo(0, scrollY0); }
$('vx').onclick = closeView;
const redo = () => { const p = $('strip').children[cur]; if (p) { const y = p.scrollTop; p.innerHTML = page(vl[cur]); p.scrollTop = y; fun.paintCard(p, vl[cur]); } };
$('strip').addEventListener('click', e => {
  const a = e.target.closest('button[data-a]')?.dataset.a, c = vl[cur]; if (!a || !c) return;
  if (a === 'more') { c.qty++; put(c); redo(); }
  if (a === 'less' && c.qty > 1) { c.qty--; put(c); redo(); }
  if (a === 'crop') recrop(c);
  if (a === 'link') { closeView(); relink = c; shot = null; job++; slip('Find the right card', 'Search by name. Add the number if you can.', c.name); lookup(c.name + (c.no && !c.cid ? ' ' + c.no : '')); }
  if (a === 'del') feed(c);
  if (a === 'rm') feed(c, true);
});
/* take a card out of the collection. Once the buddy has hatched, he eats it */
let feeding = false;
function feed(c, away) {
  if (feeding || !cards.includes(c)) return; const N = pal.now() ? pal.name() : 'The egg';
  if (pal.id() === 'chonk' && !away) { /* he eats a copy, the card stays */
    if (pal.had(c)) { toast(`${N} had this one today. Try another card!`); beep([[260, 0, .07], [200, .08, .1]], .08, 'square', .04); return; }
    feeding = true; feast(c, () => { pal.meal(c); closeView(); }).then(() => { feeding = false; fun.flag('snack'); toast(`${N} ate a copy. Your card is safe.`); return pal.grown(); }); return;
  }
  const one = c.qty > 1 && pal.now(), gone = () => { if (one) { c.qty--; put(c); } else { cards = cards.filter(x => x !== c); bin.add(c.id); } }, back = () => { if (one) { c.qty++; put(c); } else if (!cards.includes(c)) { bin.back(c.id); cards.push(c); put(c); } draw(); };
  if (!pal.now() || away) { gone(); closeView(); toast(c.name + ' removed', 'Undo', back); return; }
  feeding = true; const sad = sadAbout(c); feast(c, () => { gone(); pal.ate(1); closeView(); }).then(() => { feeding = false; fun.flag(sad || 'snack'); toast(one ? `Ate 1 ${c.name}, ${c.qty} left` : `${c.name} was eaten`, 'Undo', () => { pal.ate(-1); back(); }); return pal.grown(); });
}
$('strip').addEventListener('change', e => {
  const a = e.target.dataset.a, c = vl[cur]; if (!c) return;
  if (a === 'fin') c.fin = e.target.value;
  if (a === 'own') { const n = parseFloat(e.target.value.replace(',', '.').replace(/[^\d.]/g, '')); c.own = Number.isFinite(n) ? n : null; }
  put(c); redo();
});

const packRaw = cv => new Promise(ok => { const c = cv.width > 1200 ? smaller(cv, 1200) : cv; c.toBlob(ok, 'image/jpeg', .82); });
async function setPhoto(c, k) { c.hue = tint(k); [c.photo, c.thumb] = await Promise.all([toBlob(k, 900, .88), toBlob(k, 330, .82)]); for (const x of ['t', 'b']) { const o = urls.get(c.id + x); if (o) { URL.revokeObjectURL(o); urls.delete(c.id + x); } } }
/* drag four corners by hand */
function cropper(cv, quad, done) {
  const el = $('crop'), im = el.querySelector('canvas'), g = im.getContext('2d'), P = el.clientWidth || innerWidth; el.hidden = false; const box = el.querySelector('.cz').getBoundingClientRect(), k = Math.min(box.width / cv.width, box.height / cv.height), dpr = Math.min(3, devicePixelRatio || 1);
  im.style.width = cv.width * k + 'px'; im.style.height = cv.height * k + 'px'; im.width = cv.width * k * dpr; im.height = cv.height * k * dpr; const Z = k * dpr, q = quad.map(p => [...p]); let hold = -1, off = [0, 0]; const pic2 = smaller(cv, Math.min(cv.width, Math.max(60, Math.round(im.width))));
  const paint = () => {
    g.drawImage(pic2, 0, 0, im.width, im.height); g.fillStyle = '#0009'; g.beginPath(); g.rect(0, 0, im.width, im.height); q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] * Z, p[1] * Z)); g.closePath(); g.fill('evenodd');
    g.strokeStyle = '#ffe27a'; g.lineWidth = 2.5 * dpr; g.beginPath(); q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] * Z, p[1] * Z)); g.closePath(); g.stroke();
    q.forEach((p, i) => { g.beginPath(); g.arc(p[0] * Z, p[1] * Z, 13 * dpr, 0, 7); g.fillStyle = i === hold ? '#ff7a3d99' : '#ffe27a66'; g.fill(); g.stroke(); });
    if (hold >= 0) { /* a magnifier, so the finger does not hide the corner */ const [x, y] = q[hold], R = 48 * dpr, cx = x * Z < im.width / 2 ? im.width - R - 8 * dpr : R + 8 * dpr, cy = R + 8 * dpr, w = R / (Z * 2.4); g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.fillStyle = '#222'; g.fillRect(cx - R, cy - R, R * 2, R * 2); g.drawImage(cv, x - w, y - w, w * 2, w * 2, cx - R, cy - R, R * 2, R * 2); g.fillStyle = '#ff7a3d'; g.fillRect(cx - dpr, cy - 14 * dpr, 2 * dpr, 28 * dpr); g.fillRect(cx - 14 * dpr, cy - dpr, 28 * dpr, 2 * dpr); g.restore(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); }
  };
  const at2 = e => { const b = im.getBoundingClientRect(); return [(e.clientX - b.left) / k, (e.clientY - b.top) / k]; };
  im.onpointerdown = e => { const [x, y] = at2(e); let d = 60 / k; q.forEach((p, i) => { const v = Math.hypot(p[0] - x, p[1] - y); if (v < d) { d = v; hold = i; } }); if (hold < 0) return; off = [q[hold][0] - x, q[hold][1] - y]; im.setPointerCapture?.(e.pointerId); paint(); };
  im.onpointermove = e => { if (hold < 0) return; const [x, y] = at2(e); q[hold] = [Math.max(0, Math.min(cv.width, x + off[0])), Math.max(0, Math.min(cv.height, y + off[1]))]; paint(); }; im.onpointerup = im.onpointercancel = () => { hold = -1; paint(); };
  $('cq').onclick = () => { el.hidden = true; }; $('ca').onclick = () => { const f = findCard(cv, { x: 0, y: 0, w: cv.width, h: Math.min(cv.height, cv.width * CH / CW) }); f.quad.forEach((p, i) => { q[i] = p; }); paint(); }; $('ck').onclick = () => { el.hidden = true; done(q); }; paint();
}
async function recrop(c) {
  try {
    const u = URL.createObjectURL(c.raw || c.photo), im = new Image(); im.src = u; await im.decode(); URL.revokeObjectURL(u); const cv = toCv(im), q = c.raw && c.quad ? c.quad.map(p => p.map(v => v * cv.width)) : boxQuad({ x: 0, y: 0, w: cv.width, h: cv.height });
    cropper(cv, q, async n => { if (!c.raw) c.raw = await packRaw(cv); c.quad = n.map(p => p.map(v => v / cv.width)); await setPhoto(c, polish(flatten(cv, n, 900))); c.flat = 1; await put(c); redo(); toast('Crop saved'); });
  } catch { toast('That photo could not be opened.'); }
}

/* photos saved before the app could crop: find the card in them and keep only that */
async function straighten(on) {
  const L = cards.filter(c => c.photo && !c.flat); let n = 0;
  for (const [i, c] of L.entries()) {
    on(L.length - i); await new Promise(r => setTimeout(r, 30));
    try {
      const u = URL.createObjectURL(c.photo), im = new Image(); im.src = u; await im.decode(); URL.revokeObjectURL(u); const cv = toCv(im), f = findCard(cv, { x: 0, y: 0, w: cv.width, h: cv.height });
      if (f.sure > .75) { c.raw = await packRaw(cv); c.quad = f.quad.map(p => p.map(v => v / cv.width)); await setPhoto(c, polish(flatten(cv, f.quad, 900))); n++; }
      c.flat = 1; await put(c);
    } catch {}
  }
  return n;
}

/* ---------- options: backup, restore, prices ---------- */
const b64 = b => b ? new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }) : null;
const unb64 = s => { if (typeof s !== 'string' || !s.startsWith('data:image/')) return undefined; const a = atob(s.slice(s.indexOf(',') + 1)), u = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); return new Blob([u], { type: 'image/jpeg' }); };
$('more').onclick = () => {
  $('slip').innerHTML = `<h2>Options</h2><p>Cards and photos are saved only on this phone. Make a backup now and then.</p><div class="stack"><button class="btn or" id="o1">Save a backup</button><button class="btn" id="o2">Restore a backup</button><button class="btn" id="o8">Safety copies</button><button class="btn" id="o3">Update all prices</button><button class="btn" id="o9">My pets</button><button class="btn" id="o5">Sound: ${quiet() ? 'off' : 'on'}</button>${cards.some(c => c.photo && !c.flat) ? '<button class="btn" id="o7">Straighten my old photos</button>' : ''}<button class="btn" id="o6">Unwrap the present again</button><button class="btn wh" id="o4">Close</button></div><p style="margin:14px 0 0;font-size:14px">An unofficial fan-made gift, not linked to Nintendo or The Pokémon Company. Card data and prices from TCGdex. Version ${APP}.</p>`;
  $('sheet').hidden = false; $('o4').onclick = closeSlip; $('o9').onclick = () => { closeSlip(); pal.open(); };
  let ready = null;
  $('o1').onclick = async () => {
    const b = $('o1');
    if (!ready) {
      b.disabled = true; b.textContent = 'Preparing...';
      const out = []; for (const c of cards) out.push({ ...c, raw: undefined, photo: await b64(c.photo), thumb: await b64(c.thumb) });
      const d = new Date(); ready = new File([JSON.stringify({ app: 'the-case', v: 1, me: extras.save(), cards: out })], `vinnys-pokemons-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`, { type: 'application/json' });
      b.disabled = false; b.textContent = 'Backup is ready, tap to save'; return;
    }
    if (navigator.canShare?.({ files: [ready] })) { try { await navigator.share({ files: [ready] }); keep.saved(); closeSlip(); } catch {} }
    else { const a = document.createElement('a'), u = URL.createObjectURL(ready); a.href = u; a.download = ready.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9e3); keep.saved(); closeSlip(); }
  };
  $('o5').onclick = () => { try { localStorage.mute = quiet() ? '0' : '1'; } catch {} $('o5').textContent = 'Sound: ' + (quiet() ? 'off' : 'on'); beep(ARP); };
  if ($('o7')) $('o7').onclick = async () => { $('o7').disabled = true; const n = await straighten(k => { if ($('o7')) $('o7').textContent = `Working, ${k} left`; }); closeSlip(); draw(); toast(`${n} ${n === 1 ? 'photo' : 'photos'} straightened`); };
  $('o6').onclick = () => { closeSlip(); unwrap(); };
  $('o2').onclick = () => $('rest').click(); $('o8').onclick = () => keep.list();
  $('o3').onclick = async () => { closeSlip(); toast('Updating prices...'); const r = await refresh(true); toast(r.bad ? `${r.n} updated, ${r.bad} could not be reached` : `${r.n} ${r.n === 1 ? 'price' : 'prices'} updated`); };
};
/* a backup file can come from anywhere, so only known fields of the right kind get in */
function safeCard(c) {
  if (!c || typeof c.id !== 'string' || !c.id || c.id.length > 80 || typeof c.name !== 'string') return null;
  const str = (v, n = 120) => typeof v === 'string' ? v.slice(0, n) : '', n0 = v => Number.isFinite(v) ? v : 0, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, names = o => Object.keys(obj(o)).filter(k => /^[\w-]{1,40}$/.test(k) && k !== '__proto__').slice(0, 20);
  const prices = {}, ph = {};
  for (const k of names(c.prices)) { const p = obj(c.prices[k]); prices[k] = { lowPrice: num(p.lowPrice), midPrice: num(p.midPrice), highPrice: num(p.highPrice), marketPrice: num(p.marketPrice) }; }
  for (const k of names(c.ph)) if (Array.isArray(c.ph[k])) ph[k] = c.ph[k].filter(x => Array.isArray(x) && /^\d{4}-\d\d-\d\d$/.test(x[0]) && num(x[1])).slice(-400).map(x => [x[0], x[1]]);
  const k = { id: c.id, cid: str(c.cid, 60), name: str(c.name), no: str(c.no, 20), set: str(c.set), of: n0(c.of), rar: str(c.rar), fin: str(c.fin, 40), prices, ph, own: num(c.own), qty: Math.min(9999, Math.max(1, parseInt(c.qty) || 1)), added: n0(c.added) || Date.now(), at: n0(c.at), hue: Number.isFinite(c.hue) ? c.hue : null, first: num(c.first), flat: c.flat ? 1 : 0, photo: unb64(c.photo), thumb: unb64(c.thumb) };
  if (typeof c.type === 'string') k.type = c.type.slice(0, 40); return k;
}
$('rest').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const j = JSON.parse(await f.text()); if (j.app !== 'the-case' || !Array.isArray(j.cards)) throw 0;
    let n = 0;
    for (const c of j.cards) {
      const k = safeCard(c); if (!k || cards.some(x => x.id === k.id)) continue;
      await put(k); cards.push(k); n++;
    }
    extras.load(j.me); closeSlip(); draw(); toast(`${n} ${n === 1 ? 'card' : 'cards'} restored`);
  } catch { toast('That is not a backup from this app.'); }
};

let tt;
function toast(t, label, fn) {
  clearTimeout(tt); const e = $('toast'), b = e.querySelector('button'), ms = label ? 9000 : 3000; e.querySelector('span').textContent = t; b.hidden = !label; b.textContent = label || '';
  e.className = $('cam').hidden ? $('view').hidden ? '' : 'inview' : 'incam'; e.style.setProperty('--ms', ms + 'ms'); e.hidden = true; void e.offsetWidth;
  b.onclick = () => { clearTimeout(tt); e.hidden = true; fn(); }; e.hidden = false; tt = setTimeout(() => { e.hidden = true; }, ms);
}

$('shut').onclick = openCam; $('cx').onclick = closeCam; $('snap').onclick = snap; $('lit').onclick = tapLit;
$('cl').onclick = () => { $('file').removeAttribute('capture'); $('file').click(); };
$('cs').onclick = () => { job++; relink = null; shot = null; slip('Which card is it?', 'Search by name. Add the number if you can.'); $('sq').focus(); };

/* a second quick tap or two fingers must not zoom the whole app, there would be no way back */
for (const n of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1 && !e.target.closest?.('.mat')) e.preventDefault(); }, { passive: false });
{ const vp = document.querySelector('meta[name=viewport]'), base = vp.content; let busy = 0; visualViewport?.addEventListener('resize', () => { if (busy || visualViewport.scale < 1.02) return; busy = 1; vp.content = base.replace('initial-scale=1', 'initial-scale=1.0001'); setTimeout(() => { vp.content = base; busy = 0; }, 350); }); }
/* the zoom itself starts with a second touch right after the first. That one is taken over here and passed on as a plain tap */
{ let t0 = 0, x0 = 0, y0 = 0; document.addEventListener('touchend', e => {
  const t = performance.now(), c = e.changedTouches[0], el = e.target, near = Math.hypot(c.clientX - x0, c.clientY - y0) < 60, quick = t - t0 < 450 && near; t0 = t; x0 = c.clientX; y0 = c.clientY;
  if (!quick || e.touches.length || !e.cancelable || el.closest?.('input,select,textarea,label')) return; e.preventDefault(); el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: c.clientX, clientY: c.clientY }));
}, { passive: false }); }
/* and if a phone zooms anyway, a button inside the visible part brings the normal size back */
{ const b = $('fitb'), vv = window.visualViewport, look = () => { const on = vv.scale > 1.04; b.hidden = !on; if (on) { b.style.transform = `translate(${vv.offsetLeft + 12}px,${vv.offsetTop + vv.height * .5 - 30}px) scale(${1 / vv.scale})`; } }; if (vv) { vv.addEventListener('resize', look); vv.addEventListener('scroll', look); } b.onclick = () => location.replace(location.pathname + '?fit=' + Date.now()); }
/* a photo that cannot be shown becomes a name tile instead of a question mark */
document.addEventListener('error', e => { const i = e.target; if (i.tagName !== 'IMG' || !i.src.startsWith('blob:')) return; const b = i.closest('.cd,.tf'), k = [...urls].find(x => x[1] === i.src)?.[0], c = k && cards.find(x => x.id === k.slice(0, -1)); if (b && c) { b.classList.add('txt'); i.replaceWith(document.createTextNode(c.name)); } }, true);

/* ---------- start ---------- */
(async () => {
  const solo = navigator.standalone || matchMedia('(display-mode: standalone)').matches, ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  /* iOS reports a page that is too short when opened from the Home Screen */
  const size = () => { const H = solo && ios && innerWidth < innerHeight ? Math.max(screen.height, innerHeight) : innerHeight, r = document.documentElement.style; r.setProperty('--H', H + 'px'); r.setProperty('--gap', H - innerHeight + 'px'); };
  size(); addEventListener('resize', size);
  try { $('so').value = localStorage.sort || 'new'; } catch {}
  if (!$('so').value) $('so').value = 'new';
  if (ios && !solo) { let s; try { s = localStorage.here; } catch {} $('inst').hidden = !!s; }
  $('here').onclick = () => { $('inst').hidden = true; firstTime(); try { localStorage.here = 1; } catch {} };
  try { cards = await loadCards(); } catch { toast('Saved cards could not be opened. Close the app and try again.'); }
  /* the other scripts have to be in before the first drawing */
  if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
  Hats.check(); draw(); pal.start(); firstTime(); keep.start().catch(() => {}).then(() => { if (navigator.onLine) refresh(); });
})();
