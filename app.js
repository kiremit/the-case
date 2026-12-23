'use strict';
const API = 'https://api.tcgdex.net/v2/en';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const money = n => n == null ? '' : '$' + n.toLocaleString('en-US', n >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const DAY = 864e5;

/* ---------- storage: everything stays on this phone ---------- */
let cards = [];
const openDb = new Promise((ok, no) => {
  const r = indexedDB.open('the-case', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('cards', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
async function tx(mode, fn) {
  const db = await openDb;
  return new Promise((ok, no) => {
    const t = db.transaction('cards', mode), r = fn(t.objectStore('cards'));
    t.oncomplete = () => ok(r?.result);
    t.onerror = t.onabort = () => no(t.error);
  });
}
const put = c => tx('readwrite', s => s.put(c)).catch(() => toast('Could not save. Your phone may be full.'));
const drop = id => tx('readwrite', s => s.delete(id));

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
  c.set = d.set?.name || ''; c.of = d.set?.cardCount?.official || 0; c.rar = d.rarity || '';
  c.prices = pr; c.at = Date.now();
  /* 1st Edition is rare and pricey, so it is only used when picked by hand */
  if (!pr[c.fin]) { const K = Object.keys(pr), std = K.filter(k => !/1st|first/i.test(k)), ok = std.length ? std : K; c.fin = ok.find(k => num(pr[k].marketPrice)) || ok[0] || ''; }
}
async function refresh(force) {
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
    const all = [], byName = new Map(), byNo = new Map(), byCore = new Map(), push = (m, k, v) => { const a = m.get(k); a ? a.push(v) : m.set(k, [v]); };
    for (const c of list) {
      const id = String(c.id), sid = id.slice(0, id.lastIndexOf('-')), st = S.get(sid);
      if (digital.has(sid) || /\/tcgp\//.test(c.image || '') || (!pocket && /^([AB]\d+[a-z]?|P-[AB])$/.test(sid))) continue;
      const o = { id, name: c.name, no: String(c.localId), set: st?.name || '', of: st?.cardCount?.official || 0, img: /^https:\/\/assets\.tcgdex\.net\//.test(c.image || '') ? c.image + '/low.webp' : '' };
      all.push(o); push(byName, norm(o.name), o);
      for (const w of new Set(core(o.name).split(' '))) push(byCore, w, o);
      if (/^\d+$/.test(o.no) && o.of) push(byNo, +o.no + '/' + o.of, o);
    }
    const names = [...byName].filter(([k]) => k.length > 2).map(([k, v]) => ({ k, name: v[0].name }));
    /* bare names too, because suffix logos are rarely readable */
    const seen = new Set(names.map(n => n.k));
    for (const c of all) { const k = norm(core(c.name)); if (k.length > 2 && !seen.has(k)) { seen.add(k); names.push({ k, name: core(c.name) }); } }
    return { all, byName, byNo, byCore, names };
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
      if (!o || o.v < v) found.set(x.k, { v, s, h, name: x.name });
    }
  }
  return [...found.values()].sort((a, b) => b.v - a.v);
}

/* ---------- comparing the photo with catalog pictures ---------- */
const GW = 16, GH = 22, GN = GW * GH;
const gcv = document.createElement('canvas'); gcv.width = GW; gcv.height = GH;
const gx = gcv.getContext('2d', { willReadFrequently: true });
function grid(src, x, y, w, h) {
  gx.fillStyle = '#777'; gx.fillRect(0, 0, GW, GH); gx.imageSmoothingQuality = 'high'; gx.drawImage(src, x, y, w, h, 0, 0, GW, GH);
  const d = gx.getImageData(0, 0, GW, GH).data, o = new Float32Array(GN * 3);
  for (let c = 0; c < 3; c++) {
    let m = 0, v = 0; for (let i = 0; i < GN; i++) m += d[i * 4 + c]; m /= GN;
    for (let i = 0; i < GN; i++) { const q = d[i * 4 + c] - m; o[c * GN + i] = q; v += q * q; }
    v = Math.sqrt(v * 3) || 1; for (let i = 0; i < GN; i++) o[c * GN + i] /= v;
  }
  return o;
}
/* step down in halves so small copies stay clean */
function smaller(src, w) { let c = src; while (c.width > w * 2) { const n = canvas(c.width >> 1, c.height >> 1); n.getContext('2d').drawImage(c, 0, 0, n.width, n.height); c = n; } const n = canvas(w, Math.round(src.height * w / src.width)); n.getContext('2d').drawImage(c, 0, 0, n.width, n.height); return n; }
function views(sc) {
  const k = 72 / sc.box.w, s = smaller(sc.cv, Math.round(sc.cv.width * k)), b = sc.box, out = [];
  for (const z of [.7, .76, .82, .88, .94, 1, 1.07]) for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const w = b.w * z, h = b.h * z, x = b.x + (b.w - w) / 2 + i * b.w * .035, y = b.y + (b.h - h) / 2 + j * b.w * .035;
    out.push({ r: { x, y, w, h }, g: grid(s, x * k, y * k, w * k, h * k) });
  }
  return out;
}
const pics = new Map();
function picGrid(c) {
  if (!c.img) return null;
  if (!pics.has(c.img)) pics.set(c.img, (async () => {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000);
    try { const r = await fetch(c.img, { signal: ctl.signal }); if (!r.ok) throw 0; const u = URL.createObjectURL(await r.blob()), i = new Image(); i.src = u; try { await i.decode(); return grid(smaller(i.width ? toCv(i) : 0, 64), 0, 0, 64, Math.round(64 * i.height / i.width)); } finally { URL.revokeObjectURL(u); } }
    catch { pics.delete(c.img); return null; } finally { clearTimeout(t); }
  })());
  return pics.get(c.img);
}
function toCv(i) { const c = canvas(i.naturalWidth, i.naturalHeight); c.getContext('2d').drawImage(i, 0, 0); return c; }
async function compare(sc, L, on) {
  const V = views(sc), todo = L.slice(0, 180); let fails = 0, done = 0;
  const work = async () => {
    for (let c; (c = todo.shift());) {
      if (sc.job !== job) return;
      const g = await picGrid(c); on?.(++done / Math.min(L.length, 180));
      if (!g) { if (++fails > 7 && fails === done) todo.length = 0; continue; }
      let best = -1, r = null;
      for (const v of V) { let s = 0; for (let i = 0; i < g.length; i++) s += g[i] * v.g[i]; if (s > best) { best = s; r = v.r; } }
      c.look = best; c.rect = r;
    }
  };
  await Promise.all(Array.from({ length: 8 }, work));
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
  for (let i = 0; i < d.length; i += 4) hist[d[i] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8]++;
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
async function readNames(sc, C) {
  const w = await reader(), b = sc.box; let best = [];
  /* the card is rarely held perfectly, so try a few areas and sizes until a clear, large name turns up */
  for (const [psm, top, part, size] of [['11', 0, .35, 1100], ['6', -.05, .27, 900], ['11', -.05, .27, 1300], ['11', .1, .35, 1100], ['6', .04, .22, 1000]]) {
    await w.setParameters({ tessedit_pageseg_mode: psm, tessedit_char_whitelist: '' });
    const x = Math.max(0, b.x - b.w * .02), y = Math.max(0, b.y + top * b.h), h = b.h * part;
    const cv = strip(sc.cv, x / sc.cv.width, y / sc.cv.height, Math.min(sc.cv.width - x, b.w * 1.04) / sc.cv.width, h / sc.cv.height, size, 0);
    const { data } = await w.recognize(cv, {}, { blocks: true, text: false }), k = h / cv.height / b.h;
    if (sc.job !== job) return best;
    const lines = (data.blocks || []).flatMap(q => q.paragraphs).flatMap(q => q.lines).map(l => l.words.flatMap(x => x.text.split(/[^\p{L}\p{N}'’é-]+/u).filter(Boolean).map(text => ({ text, h: (x.bbox.y1 - x.bbox.y0) * k }))));
    best = best.concat(bestNames(C, lines)).sort((p, q) => q.v - p.v);
    if (best[0]?.s > .86 && best[0].h > .024) break;
  }
  return best;
}
async function readNumbers(sc, C, want) {
  const w = await reader(), b = sc.box, out = [];
  await w.setParameters({ tessedit_pageseg_mode: '11', tessedit_char_whitelist: '0123456789/' });
  /* bottom right on older cards, bottom left on newer ones. Only numbers that exist count. */
  for (const [x, inv] of [[.5, 0], [0, 0], [.5, 1], [0, 1]]) {
    const sx = Math.max(0, b.x + (x - .03) * b.w), sy = b.y + b.h * .8, sw = Math.min(b.w * .56, sc.cv.width - sx), sh = Math.min(b.h * .25, sc.cv.height - sy);
    const t = (await w.recognize(strip(sc.cv, sx / sc.cv.width, sy / sc.cv.height, sw / sc.cv.width, sh / sc.cv.height, 1500, inv))).data.text;
    for (const m of t.matchAll(/(\d{1,3})\s*\/\s*(\d{2,3})(?!\d)/g)) for (const c of C.byNo.get(+m[1] + '/' + +m[2]) || []) if (!out.includes(c)) out.push(c);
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
  $('ct').textContent = 'Fit the card in the frame';
  if (stream?.active) { $('vid').play().catch(() => {}); return; }
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } });
    if (!camOn) { s.getTracks().forEach(t => t.stop()); return; }
    stream = s; $('vid').srcObject = s; await $('vid').play();
  } catch { $('ct').textContent = 'No camera access. Tap the round button to take a photo instead.'; }
}
function stopCam() { stream?.getTracks().forEach(t => t.stop()); stream = null; $('vid').srcObject = null; }
function closeCam() { camOn = false; stopCam(); $('cam').hidden = true; document.body.style.overflow = ''; draw(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) stopCam(); else if (camOn && $('sheet').hidden) startCam(); });

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function snap() {
  const v = $('vid');
  if (!stream?.active || !v.videoWidth) { $('file').setAttribute('capture', 'environment'); $('file').click(); return; }
  const f = $('fr').getBoundingClientRect(), b = v.getBoundingClientRect(), k = Math.max(b.width / v.videoWidth, b.height / v.videoHeight);
  const ox = (v.videoWidth - b.width / k) / 2, oy = (v.videoHeight - b.height / k) / 2;
  const w = f.width / k, h = f.height / k, x = ox + (f.left - b.left) / k, y = oy + (f.top - b.top) / k, m = w * .1;
  const X = Math.max(0, x - m), Y = Math.max(0, y - m), W = Math.min(v.videoWidth, x + w + m) - X, H = Math.min(v.videoHeight, y + h + m) - Y, q = Math.min(1, 1900 / W), c = canvas(Math.round(W * q), Math.round(H * q));
  c.getContext('2d').drawImage(v, X, Y, W, H, 0, 0, c.width, c.height);
  v.pause(); found({ cv: c, box: { x: (x - X) * q, y: (y - Y) * q, w: w * q, h: h * q } });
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
  $('slip').innerHTML = `<div class="shot">${u ? `<span class="cd"><img src="${u}" alt=""></span>` : ''}<div><h2 id="st">${esc(title)}</h2><p id="sn" role="status">${esc(note)}</p></div></div><div id="hits"></div><form class="sf" id="sf"><input id="sq" placeholder="Name, or name and number" aria-label="Search card name" autocomplete="off" autocapitalize="words" value="${esc(q || '')}"><button class="btn">Search</button></form><div class="stack">${relink ? '' : '<button class="btn wh" id="plain">Save without a price match</button>'}<button class="btn wh" id="again">${relink || !shot ? 'Cancel' : 'Take the photo again'}</button></div>`;
  $('sheet').hidden = false;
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

/* the part of the photo that is the card */
function cutOut(sc, r, w) {
  const c = canvas(w, Math.round(w * 88 / 63)), g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high';
  g.drawImage(sc.cv, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height); return c;
}
let scan = null;
async function found(sc) {
  const me = sc.job = ++job; relink = null; scan = sc; shot = cutOut(sc, sc.box, 900);
  const b = await toBlob(shot, 240, .8); if (me !== job) return;
  shotUrl = URL.createObjectURL(b); slip('Reading the card', 'This takes a few seconds.');
  let C;
  try { C = await catalog(); } catch { if (me === job) tell('No connection', 'The card list could not be loaded. Try again when you are online.'); return; }
  let names, nums, L, ids0;
  try {
    names = await readNames(sc, C); if (me !== job) return;
    const top = names.filter(n => n.v > names[0].v - .16).slice(0, 3), ids = new Set();
    L = top.flatMap(n => kin(C, n.name)).filter(c => !ids.has(c.id) && ids.add(c.id));
    if (top[0]) tell('Looks like ' + top[0].name, 'Finding the right one.');
    ids0 = ids;
    nums = await readNumbers(sc, C, L.length ? ids : null); if (me !== job) return;
    const both = nums.filter(c => ids.has(c.id));
    if (!L.length || (!both.length && names[0].s < .85)) L = L.concat(nums.filter(c => !ids.has(c.id)));
    nums = new Set(nums.map(c => c.id));
    /* the ones that fit the number go first, so they are compared first */
    L.sort((a, b) => nums.has(b.id) - nums.has(a.id));
  } catch { if (me === job) tell('Which card is it?', 'The text could not be read. Search for it below.'); return; }
  if (!L.length) { tell('Which card is it?', 'No match from the photo. Search for it below.'); return; }
  for (const c of L) { c.look = 0; c.rect = null; }
  if (L.length > 1) await compare(sc, L, p => { if (me === job) $('sn').textContent = `Comparing pictures, ${Math.round(p * 100)}%`; });
  if (me !== job || $('sq').value) return;
  const eyes = Math.max(...L.map(c => c.look)), weak = !names[0] || names[0].s < .86 || names[0].h < .024;
  if (weak && eyes > 0 && eyes < .5 && !L.some(c => nums.has(c.id) && ids0.has(c.id))) { tell('Which card is it?', 'Not sure from this photo. Fill the frame with the card, or search below.'); return; }
  const score = c => c.look + (nums.has(c.id) ? .3 : 0);
  L.sort((a, b) => score(b) - score(a));
  const sure = L.length === 1 || score(L[0]) - score(L[1]) > .05 && (L[0].look > .5 || nums.has(L[0].id));
  tell(sure ? 'Is this it?' : 'Which one is it?', 'Tap the right card to add it.'); show(L, sure);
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
  if (relink) {
    const c = relink;
    if (!d) { tell('No connection', 'Try again in a moment.'); return; }
    c.fin = ''; c.own = null; applyCard(c, d); await put(c); closeSlip(); draw(); openView(c.id); return;
  }
  if (shot && scan && h.rect && h.look > .5) shot = cutOut(scan, h.rect, 900);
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
      await put(c); cards.push(c); fresh.add(c.id);
      note = [`${c.name} added`, 'Undo', () => { cards = cards.filter(x => x !== c); drop(c.id); draw(); }];
    }
    navigator.storage?.persist?.().catch(() => {});
    if (camOn) $('cn').textContent = ++added + ' added';
    closeSlip(); draw();
    show3(it, { copies: it.qty, before, after: before + 1 }).then(() => { toast(...note); scene.hop(); });
  } finally { adding = false; }
}

/* ---------- the shelves ---------- */
let list = [];
const fresh = new Set();
function draw() {
  const q = norm($('q').value), s = $('so').value, cmp = (a, b) => String(a || '').localeCompare(String(b || ''), 'en', { numeric: true });
  const n = cards.reduce((a, c) => a + c.qty, 0), v = cards.reduce((a, c) => a + c.qty * (price(c) || 0), 0);
  $('cnt').textContent = `${n.toLocaleString('en-US')} ${n === 1 ? 'card' : 'cards'}`; $('lvl').textContent = Math.floor(n / 10) + 1; $('xp').innerHTML = Array.from({ length: 10 }, (_, i) => `<i${i < n % 10 ? ' class="on"' : ''}></i>`).join(''); $('xp').setAttribute('aria-label', `${10 - n % 10} more cards to the next level`); $('sum').textContent = v ? money(v) : '$0';
  $('find').hidden = !cards.length && !q;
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
  $('main').innerHTML = h;
  if ($('cam').hidden) fresh.clear();
}
$('main').onclick = e => { const b = e.target.closest('[data-id]'); if (b) openView(b.dataset.id); };
$('q').oninput = draw; $('so').onchange = () => { draw(); try { localStorage.sort = $('so').value; } catch {} };
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; draw(); } });

/* ---------- one big card ---------- */
let vl = [], cur = -1, scrollY0 = 0;
const page = c => {
  const p = price(c), t = p == null ? 'No price' : money(p), u = pic(c, 1), V = Object.keys(c.prices || {}), v = c.prices?.[c.fin];
  const line = (a, b) => `<div class="ln"><span>${a}</span>${b}</div>`;
  return `<div class="pr" style="--fs:${Math.round(100 / (t.length * .42) * 10) / 10}vw">${t}</div><div class="cd${u ? '' : ' txt'}">${u ? `<img src="${u}" alt="Photo of ${esc(c.name)}">` : esc(c.name)}</div>
  <div class="info"><h2>${esc(c.name)}</h2><p>${esc([c.set, c.no && c.no + (c.of ? '/' + c.of : ''), c.rar].filter(Boolean).join(', ') || 'Not matched to a card yet')}</p>
  ${line('Copies', '<span class="st"><button data-a="less" aria-label="One less">&minus;</button><b>' + c.qty + '</b><button data-a="more" aria-label="One more">+</button></span>')}
  ${V.length > 1 ? line('Finish', `<select data-a="fin" aria-label="Finish">${V.map(k => `<option value="${esc(k)}"${k === c.fin ? ' selected' : ''}>${esc(finName(k))}</option>`).join('')}</select>`) : ''}
  ${v && num(v.lowPrice) ? line('Lowest listing', `<b>${money(v.lowPrice)}</b>`) : ''}${v && num(market(c)) ? line('Market price', `<b>${money(market(c))}</b>`) : ''}
  ${line('Your own price', `<input data-a="own" inputmode="decimal" placeholder="$" aria-label="Your own price" value="${c.own ?? ''}">`)}
  <div class="ln"><button data-a="link" style="min-height:48px;text-decoration:underline">${c.cid ? 'Wrong card?' : 'Find its price'}</button><button data-a="del" style="min-height:48px;text-decoration:underline">Remove</button></div>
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
  $('vn').textContent = `${i + 1} of ${vl.length}`;
}
$('strip').addEventListener('scroll', () => focusPg(Math.round($('strip').scrollLeft / $('strip').clientWidth)), { passive: true });
function closeView() { $('view').hidden = true; $('strip').innerHTML = ''; document.body.style.overflow = ''; draw(); scrollTo(0, scrollY0); }
$('vx').onclick = closeView;
const redo = () => { const p = $('strip').children[cur]; if (p) { const y = p.scrollTop; p.innerHTML = page(vl[cur]); p.scrollTop = y; } };
$('strip').addEventListener('click', e => {
  const a = e.target.closest('button[data-a]')?.dataset.a, c = vl[cur]; if (!a || !c) return;
  if (a === 'more') { c.qty++; put(c); redo(); }
  if (a === 'less' && c.qty > 1) { c.qty--; put(c); redo(); }
  if (a === 'link') { closeView(); relink = c; shot = null; job++; slip('Find the right card', 'Search by name. Add the number if you can.', c.name); lookup(c.name + (c.no && !c.cid ? ' ' + c.no : '')); }
  if (a === 'del') { cards = cards.filter(x => x !== c); drop(c.id); closeView(); toast(c.name + ' removed', 'Undo', () => { cards.push(c); put(c); draw(); }); }
});
$('strip').addEventListener('change', e => {
  const a = e.target.dataset.a, c = vl[cur]; if (!c) return;
  if (a === 'fin') c.fin = e.target.value;
  if (a === 'own') { const n = parseFloat(e.target.value.replace(',', '.').replace(/[^\d.]/g, '')); c.own = Number.isFinite(n) ? n : null; }
  put(c); redo();
});

/* ---------- options: backup, restore, prices ---------- */
const b64 = b => b ? new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }) : null;
const unb64 = s => { if (typeof s !== 'string' || !s.startsWith('data:image/')) return undefined; const a = atob(s.slice(s.indexOf(',') + 1)), u = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); return new Blob([u], { type: 'image/jpeg' }); };
$('more').onclick = () => {
  $('slip').innerHTML = `<h2>Options</h2><p>Cards and photos are saved only on this phone. Make a backup now and then.</p><div class="stack"><button class="btn or" id="o1">Save a backup</button><button class="btn" id="o2">Restore a backup</button><button class="btn" id="o3">Update all prices</button><button class="btn" id="o5">Sound: ${quiet() ? 'off' : 'on'}</button><button class="btn wh" id="o4">Close</button></div><p style="margin:14px 0 0;font-size:14px">An unofficial fan-made gift, not linked to Nintendo or The Pokémon Company. Card data and prices from TCGdex.</p>`;
  $('sheet').hidden = false; $('o4').onclick = closeSlip;
  let ready = null;
  $('o1').onclick = async () => {
    const b = $('o1');
    if (!ready) {
      b.disabled = true; b.textContent = 'Preparing...';
      const out = []; for (const c of cards) out.push({ ...c, photo: await b64(c.photo), thumb: await b64(c.thumb) });
      const d = new Date(); ready = new File([JSON.stringify({ app: 'the-case', v: 1, cards: out })], `vinnys-pokemons-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`, { type: 'application/json' });
      b.disabled = false; b.textContent = 'Backup is ready, tap to save'; return;
    }
    if (navigator.canShare?.({ files: [ready] })) { try { await navigator.share({ files: [ready] }); closeSlip(); } catch {} }
    else { const a = document.createElement('a'), u = URL.createObjectURL(ready); a.href = u; a.download = ready.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9e3); closeSlip(); }
  };
  $('o5').onclick = () => { try { localStorage.mute = quiet() ? '0' : '1'; } catch {} $('o5').textContent = 'Sound: ' + (quiet() ? 'off' : 'on'); beep(ARP); };
  $('o2').onclick = () => $('rest').click();
  $('o3').onclick = async () => { closeSlip(); toast('Updating prices...'); const r = await refresh(true); toast(r.bad ? `${r.n} updated, ${r.bad} could not be reached` : `${r.n} ${r.n === 1 ? 'price' : 'prices'} updated`); };
};
$('rest').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const j = JSON.parse(await f.text()); if (j.app !== 'the-case' || !Array.isArray(j.cards)) throw 0;
    let n = 0;
    for (const c of j.cards) {
      if (!c || typeof c.id !== 'string' || typeof c.name !== 'string' || cards.some(x => x.id === c.id)) continue;
      const k = { ...c, qty: Math.max(1, parseInt(c.qty) || 1), added: +c.added || Date.now(), own: num(c.own), hue: c.hue == null ? null : +c.hue || 0, photo: unb64(c.photo), thumb: unb64(c.thumb) };
      await put(k); cards.push(k); n++;
    }
    closeSlip(); draw(); toast(`${n} ${n === 1 ? 'card' : 'cards'} restored`);
  } catch { toast('That is not a backup from this app.'); }
};

let tt;
function toast(t, label, fn) {
  clearTimeout(tt); const e = $('toast'), b = e.lastElementChild; e.firstElementChild.textContent = t; b.hidden = !label; b.textContent = label || '';
  b.onclick = () => { e.hidden = true; fn(); }; e.hidden = false; tt = setTimeout(() => { e.hidden = true; }, label ? 5000 : 3000);
}

$('shut').onclick = openCam; $('cx').onclick = closeCam; $('snap').onclick = snap;
$('cl').onclick = () => { $('file').removeAttribute('capture'); $('file').click(); };
$('cs').onclick = () => { job++; relink = null; shot = null; slip('Which card is it?', 'Search by name. Add the number if you can.'); $('sq').focus(); };

/* ---------- start ---------- */
(async () => {
  const solo = navigator.standalone || matchMedia('(display-mode: standalone)').matches, ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  /* iOS reports a page that is too short when opened from the Home Screen */
  const size = () => { const H = solo && ios && innerWidth < innerHeight ? Math.max(screen.height, innerHeight) : innerHeight, r = document.documentElement.style; r.setProperty('--H', H + 'px'); r.setProperty('--gap', H - innerHeight + 'px'); };
  size(); addEventListener('resize', size);
  try { $('so').value = localStorage.sort || 'new'; } catch {}
  if (!$('so').value) $('so').value = 'new';
  if (ios && !solo) { let s; try { s = localStorage.here; } catch {} $('inst').hidden = !!s; }
  $('here').onclick = () => { $('inst').hidden = true; try { localStorage.here = 1; } catch {} };
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  try { cards = await tx('readonly', s => s.getAll()) || []; } catch { toast('Saved cards could not be opened. Close the app and try again.'); }
  draw(); if (navigator.onLine) refresh();
})();
