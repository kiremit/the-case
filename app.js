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

async function api(path) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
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
  if (!pr[c.fin]) c.fin = Object.keys(pr)[0] || '';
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

/* ---------- matching a scan to a card ---------- */
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const same = (a, b) => /^\d+$/.test(a) && /^\d+$/.test(b) ? +a === +b : norm(a) === norm(b);
/* how much of the card's name shows up in the text that was read, 0 to 1 */
function near(name, text) {
  const n = norm(name), t = norm(text);
  if (!n || !t) return 0;
  if (t.includes(n)) return 1;
  if (n.length < 3) return 0;
  let k = 0;
  for (let i = 0; i < n.length - 1; i++) if (t.includes(n.slice(i, i + 2))) k++;
  return k / (n.length - 1) * .9;
}
async function match(read) {
  const sets = await once('/sets');
  const m = read.no && read.of ? sets.filter(s => s.cardCount?.official === +read.of) : [];
  const out = [];
  const full = await Promise.all(m.slice(0, 12).map(s => once('/sets/' + encodeURIComponent(s.id)).catch(() => null)));
  for (const s of full) for (const c of s?.cards || [])
    if (same(String(c.localId), read.no)) out.push({ id: c.id, name: c.name, no: c.localId, set: s.name, of: read.of, score: .5 + near(c.name, read.name) });
  out.sort((a, b) => b.score - a.score);
  if (out.length && out[0].score > .8) return out;
  const words = (read.name || '').split(/[^\p{L}']+/u).filter(w => w.length > 3).sort((a, b) => b.length - a.length).slice(0, 2);
  for (const w of words) {
    const r = await search(w, read.no).catch(() => []);
    out.push(...r.filter(x => !out.some(o => o.id === x.id)).map(x => ({ ...x, score: near(x.name, read.name) * .8 + (read.no && same(String(x.no), read.no) ? .3 : 0) })).filter(x => x.score > .6));
  }
  return out.sort((a, b) => b.score - a.score);
}
/* "Name", "Name 12" or "Name 12/150" */
async function search(q, no) {
  const m = q.match(/^(.*?)\s*#?([a-z]{0,4}\d+)?(?:\s*\/\s*([a-z]{0,2}\d+))?\s*$/i);
  let name = (m?.[1] || '').trim(), n = m?.[2] || no || '';
  if (!name && m?.[2] && m?.[3]) return match({ no: m[2], of: m[3], name: '' });
  if (!name) { name = q.trim(); n = ''; }
  if (name.length < 2) return [];
  const [list, sets] = await Promise.all([once('/cards?name=' + encodeURIComponent(name)), once('/sets')]);
  const S = new Map(sets.map(s => [s.id, s]));
  return list.map(c => {
    const s = S.get(c.id.slice(0, c.id.lastIndexOf('-')));
    return { id: c.id, name: c.name, no: c.localId, set: s?.name || '', of: s?.cardCount?.official || 0 };
  }).sort((a, b) => (n ? same(String(b.no), n) - same(String(a.no), n) : 0) || (norm(b.name) === norm(name)) - (norm(a.name) === norm(name)));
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
async function read(cv) {
  const w = await reader(), out = { no: '', of: '', name: '' };
  await w.setParameters({ tessedit_pageseg_mode: '11', tessedit_char_whitelist: '0123456789/' });
  /* numbers sit bottom left on newer cards, bottom right on older ones */
  for (const [x, inv] of [[.02, 0], [.5, 0], [.02, 1], [.5, 1]]) {
    const t = (await w.recognize(strip(cv, x, .86, .48, .14, 1300, inv))).data.text;
    const m = t.match(/(\d{1,3})\s*\/\s*(\d{2,3})(?!\d)/);
    if (m) { out.no = String(+m[1]); out.of = String(+m[2]); break; }
  }
  await w.setParameters({ tessedit_pageseg_mode: '11', tessedit_char_whitelist: '' });
  for (const inv of [0, 1]) out.name += ' ' + (await w.recognize(strip(cv, .05, .01, .8, .12, 1200, inv))).data.text.replace(/\s+/g, ' ');
  out.name = out.name.trim();
  return out;
}

/* ---------- camera ---------- */
let stream = null, added = 0, job = 0, shot = null, camOn = false;
async function openCam() {
  added = 0; $('cn').textContent = ''; $('cam').hidden = false; camOn = true;
  document.body.style.overflow = 'hidden';
  reader().catch(() => {});
  await startCam();
}
async function startCam() {
  $('ct').textContent = 'Fit the card in the frame';
  if (stream?.active) { $('vid').play().catch(() => {}); return; }
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } });
    if (!camOn) { s.getTracks().forEach(t => t.stop()); return; }
    stream = s; $('vid').srcObject = s; await $('vid').play();
  } catch { $('ct').textContent = 'No camera access. Tap the orange button to take a photo instead.'; }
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
  const w = f.width / k, h = f.height / k, c = canvas(Math.round(Math.min(w, 1600)), Math.round(Math.min(w, 1600) * 88 / 63));
  c.getContext('2d').drawImage(v, ox + (f.left - b.left) / k, oy + (f.top - b.top) / k, w, h, 0, 0, c.width, c.height);
  v.pause(); found(c);
}
$('file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const u = URL.createObjectURL(f), i = new Image(); i.src = u;
  try { await i.decode(); } catch { URL.revokeObjectURL(u); toast('That photo could not be opened.'); return; }
  const r = 63 / 88, iw = i.naturalWidth, ih = i.naturalHeight, w = Math.min(iw, ih * r), h = w / r, W = Math.round(Math.min(w, 1600)), c = canvas(W, Math.round(W / r));
  c.getContext('2d').drawImage(i, (iw - w) / 2, (ih - h) / 2, w, h, 0, 0, c.width, c.height);
  URL.revokeObjectURL(u); found(c);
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
  $('slip').innerHTML = `<div class="shot">${u ? `<span class="cd"><img src="${u}" alt=""></span>` : ''}<div><h2 id="st">${esc(title)}</h2><p id="sn" role="status">${esc(note)}</p></div></div><div id="hits"></div><form class="sf" id="sf"><input id="sq" placeholder="Name, or name and number" aria-label="Search card name" autocomplete="off" autocapitalize="words" value="${esc(q || '')}"><button class="btn">Search</button></form><div class="stack">${relink ? '' : '<button class="btn wh" id="plain" style="border:1.5px solid #111">Save without a price match</button>'}<button class="btn wh" id="again">${relink || !shot ? 'Cancel' : 'Take the photo again'}</button></div>`;
  $('sheet').hidden = false;
  $('sf').onsubmit = e => { e.preventDefault(); $('sq').blur(); lookup($('sq').value); };
  $('again').onclick = closeSlip;
  if ($('plain')) $('plain').onclick = () => { const n = $('sq').value.trim(); if (!n) { $('sn').textContent = 'Type a name for this card first.'; $('sq').focus(); return; } add({ name: n }); };
}
function closeSlip() {
  job++; $('sheet').hidden = true; if (shotUrl) URL.revokeObjectURL(shotUrl); shotUrl = ''; shot = null; relink = null;
  if (camOn) startCam();
}
const tell = (t, n) => { $('st').textContent = t; $('sn').textContent = n; };
function show(list, best) {
  const me = job; hits = list.slice(0, 40);
  $('hits').innerHTML = hits.map((h, i) => `<button class="hit${best && !i ? ' best' : ''}" data-i="${i}"><span><b>${esc(h.name)}</b><small>${esc([h.set, h.no + (h.of ? '/' + h.of : '')].filter(Boolean).join(', '))}</small></span><span class="p" id="p${i}"></span></button>`).join('');
  hits.slice(0, 6).forEach((h, i) => once('/cards/' + encodeURIComponent(h.id)).then(d => {
    if (me !== job) return;
    const c = { fin: '' }; applyCard(c, d); const e = $('p' + i); if (e) e.textContent = money(market(c));
  }).catch(() => {}));
}
$('slip').addEventListener('click', e => { const b = e.target.closest('.hit'); if (b) choose(hits[+b.dataset.i]); });

async function found(cv) {
  const me = ++job; relink = null; shot = cv;
  const b = await toBlob(cv, 240, .8); if (me !== job) return;
  shotUrl = URL.createObjectURL(b); slip('Reading the card', 'This takes a few seconds.');
  let r;
  try { r = await read(cv); } catch { if (me === job) tell('Which card is it?', 'The text could not be read. Search for it below.'); return; }
  if (me !== job) return;
  tell('Looking it up', r.no ? `Number ${r.no}/${r.of}` : 'No number found, trying the name.');
  let L;
  try { L = await match(r); } catch { if (me === job) tell('No connection', 'Search again when you are online, or save it without a price.'); return; }
  if (me !== job || $('sq').value) return;
  if (!L.length) { tell('Which card is it?', 'No match from the photo. Search for it below.'); return; }
  tell(L.length > 1 ? 'Which one is it?' : 'Is this it?', 'Tap the right card to add it.');
  show(L, L[0].score > 1.2);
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
  if (d) add(null, d);
  else add({ cid: h.id, name: h.name, no: String(h.no), set: h.set, of: h.of });
}
let adding = false;
async function add(base, d) {
  if (adding) return; adding = true;
  try {
    const c = { id: crypto.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2), name: '', no: '', set: '', of: 0, rar: '', fin: '', prices: {}, own: null, qty: 1, added: Date.now(), at: 0, hue: null, ...base };
    if (d) applyCard(c, d);
    const dup = c.cid && cards.find(x => x.cid === c.cid);
    if (dup) {
      dup.qty++; await put(dup);
      toast(`${dup.name}: now ${dup.qty} copies`, 'Undo', () => { dup.qty--; put(dup); draw(); });
    } else {
      if (shot) { c.hue = tint(shot); [c.photo, c.thumb] = await Promise.all([toBlob(shot, 900, .85), toBlob(shot, 330, .8)]); }
      await put(c); cards.push(c);
      const p = price(c);
      toast(`${c.name} added${p != null ? ', ' + money(p) : ''}`, 'Undo', () => { cards = cards.filter(x => x !== c); drop(c.id); draw(); });
    }
    navigator.storage?.persist?.().catch(() => {});
    if (camOn) $('cn').textContent = ++added + ' added';
    closeSlip(); draw();
  } finally { adding = false; }
}

/* ---------- the shelves ---------- */
let list = [];
function draw() {
  const q = norm($('q').value), s = $('so').value, cmp = (a, b) => String(a || '').localeCompare(String(b || ''), 'en', { numeric: true });
  const n = cards.reduce((a, c) => a + c.qty, 0), v = cards.reduce((a, c) => a + c.qty * (price(c) || 0), 0);
  $('cnt').textContent = `${n.toLocaleString('en-US')} ${n === 1 ? 'card' : 'cards'} worth`; $('sum').textContent = v ? money(v) : '$0';
  $('find').hidden = !cards.length && !q;
  list = cards.filter(c => !q || norm(c.name + c.set + c.no).includes(q)).sort({ new: (a, b) => b.added - a.added, val: (a, b) => (price(b) || 0) - (price(a) || 0), name: (a, b) => cmp(a.name, b.name), set: (a, b) => cmp(a.set, b.set) || cmp(a.no, b.no) }[s]);
  const top = new Set(cards.filter(c => price(c) >= 5).sort((a, b) => price(b) - price(a)).slice(0, Math.max(1, Math.ceil(cards.length / 8))));
  const w = innerWidth, per = w < 560 ? 3 : w < 860 ? 5 : 7; $('main').style.setProperty('--n', per);
  let h = '';
  if (!cards.length) h = '<div class="empty"><h2>The shelves are empty</h2><p>Tap the orange button and scan your first card.</p></div>';
  else if (!list.length) h = '<div class="empty"><h2>Not in the case</h2><p>No card here matches that.</p></div>';
  const rows = Math.max(Math.ceil(list.length / per), cards.length ? 1 : 2);
  if (list.length || !cards.length) for (let r = 0; r < rows; r++) {
    const L = list.slice(r * per, r * per + per);
    h += `<section class="shelf"><div class="row">${L.map(c => { const u = pic(c); return `<button class="cd${u ? '' : ' txt'}" data-id="${esc(c.id)}" aria-label="${esc(c.name)}">${u ? `<img src="${u}" alt="" loading="lazy">` : esc(c.name)}</button>`; }).join('')}${L.length ? '' : '<span class="gap"></span>'.repeat(per)}</div><div class="rail">${L.map(c => { const p = price(c); return `<span class="tag${top.has(c) ? ' up' : ''}"><i>${c.qty > 1 ? 'x' + c.qty : esc(c.no)}</i><b>${p == null ? '?' : p >= 100 ? '$' + Math.round(p).toLocaleString('en-US') : money(p)}</b></span>`; }).join('')}</div></section>`;
  }
  $('main').innerHTML = h;
}
$('main').onclick = e => { const b = e.target.closest('[data-id]'); if (b) openView(b.dataset.id); };
$('q').oninput = draw; $('so').onchange = () => { draw(); try { localStorage.sort = $('so').value; } catch {} };
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; draw(); } });

/* ---------- one big card ---------- */
let vl = [], cur = -1, scrollY0 = 0;
const page = c => {
  const p = price(c), t = p == null ? 'No price' : money(p), u = pic(c, 1), V = Object.keys(c.prices || {}), v = c.prices?.[c.fin];
  const line = (a, b) => `<div class="ln"><span>${a}</span>${b}</div>`;
  return `<div class="pr" style="--fs:${Math.round(100 / (t.length * .43) * 10) / 10}vw">${t}</div><div class="cd${u ? '' : ' txt'}">${u ? `<img src="${u}" alt="Photo of ${esc(c.name)}">` : esc(c.name)}</div>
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
  $('slip').innerHTML = `<h2>Options</h2><p>Cards and photos are saved only on this phone. Make a backup now and then.</p><div class="stack"><button class="btn or" id="o1">Save a backup</button><button class="btn" id="o2">Restore a backup</button><button class="btn" id="o3">Update all prices</button><button class="btn wh" id="o4" style="border:1.5px solid #111">Close</button></div><p style="margin:14px 0 0;font-size:14px">An unofficial fan-made app. Card data and prices from TCGdex.</p>`;
  $('sheet').hidden = false; $('o4').onclick = closeSlip;
  let ready = null;
  $('o1').onclick = async () => {
    const b = $('o1');
    if (!ready) {
      b.disabled = true; b.textContent = 'Preparing...';
      const out = []; for (const c of cards) out.push({ ...c, photo: await b64(c.photo), thumb: await b64(c.thumb) });
      const d = new Date(); ready = new File([JSON.stringify({ app: 'the-case', v: 1, cards: out })], `the-case-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`, { type: 'application/json' });
      b.disabled = false; b.textContent = 'Backup is ready, tap to save'; return;
    }
    if (navigator.canShare?.({ files: [ready] })) { try { await navigator.share({ files: [ready] }); closeSlip(); } catch {} }
    else { const a = document.createElement('a'), u = URL.createObjectURL(ready); a.href = u; a.download = ready.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9e3); closeSlip(); }
  };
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
  } catch { toast('That is not a backup from The case.'); }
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
  try { $('so').value = localStorage.sort || 'new'; } catch {}
  if (!$('so').value) $('so').value = 'new';
  if (ios && !solo) { let s; try { s = localStorage.here; } catch {} $('inst').hidden = !!s; }
  $('here').onclick = () => { $('inst').hidden = true; try { localStorage.here = 1; } catch {} };
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  try { cards = await tx('readonly', s => s.getAll()) || []; } catch { toast('Saved cards could not be opened. Close the app and try again.'); }
  draw(); if (navigator.onLine) refresh();
})();
