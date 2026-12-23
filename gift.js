'use strict';
/* The present on day one, living cards, value over time, and the buddy. All characters here are original. */
const still = matchMedia('(prefers-reduced-motion: reduce)');
const mem = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/* ---------- value over time: one point a day ---------- */
const extras = {
  note(v, n) {
    if (!cards.length && !mem.get('hist', []).length) return; const h = mem.get('hist', []), t = today(), p = { d: t, v: Math.round(v * 100) / 100, n }, l = h[h.length - 1];
    if (l?.d === t) { if (l.v === p.v && l.n === n) return; h[h.length - 1] = p; } else h.push(p); mem.set('hist', h.slice(-1500));
  },
  save: () => ({ hist: mem.get('hist', []), pal: mem.get('pal', null), title: savedTitle(), troph: mem.get('troph', {}), flags: mem.get('flags', {}), games: { best: mem.get('best', 0), pairlvl: mem.get('pairlvl', 1), show: mem.get('show', 0), hopy: mem.get('hopy', 0), hop: mem.get('hop', 0), fight: mem.get('fight', 0), duel: mem.get('duel', 0), pairs: mem.get('pairs', {}) } }),
  load(m) {
    if (!m || typeof m !== 'object') return;
    if (Array.isArray(m.hist)) { const M = new Map([...m.hist, ...mem.get('hist', [])].filter(p => p && /^\d{4}-\d\d-\d\d$/.test(p.d) && Number.isFinite(p.v)).map(p => [p.d, { d: p.d, v: p.v, n: +p.n || 0 }])); mem.set('hist', [...M.values()].sort((a, b) => a.d < b.d ? -1 : 1)); }
    if (m.pal?.name && !mem.get('pal', {}).name) mem.set('pal', { ...mem.get('pal', {}), name: String(m.pal.name).slice(0, 16) });
    for (const k of ['troph', 'flags']) if (m[k] && typeof m[k] === 'object') mem.set(k, { ...Object.fromEntries(Object.entries(m[k]).filter(([a, b]) => /^[a-z]{1,12}$/.test(a) && (Number.isFinite(b) || /^\d{4}-\d\d-\d\d$/.test(b))).slice(0, 60)), ...mem.get(k, {}) });
    if (m.games && typeof m.games === 'object') { for (const k of ['best', 'duel', 'hop', 'fight', 'pairlvl', 'show', 'hopy']) if (Number.isFinite(m.games[k])) mem.set(k, Math.max(mem.get(k, 0), m.games[k])); const a = mem.get('pairs', {}), b = m.games.pairs || {}; for (const k of [6, 8, 10]) if (Number.isFinite(b[k]) && b[k] > 0) a[k] = Math.min(a[k] || 1e9, b[k]); mem.set('pairs', a); }
    if (typeof m.title === 'string' && m.title) { try { localStorage.title = m.title.slice(0, 24); } catch {} setTitle(savedTitle()); }
  }
};
function drawChart(cv, H) {
  const g = cv.getContext('2d'), Z = 3, W = cv.width = Math.round(cv.clientWidth / Z), h = cv.height = Math.round(cv.clientHeight / Z); g.clearRect(0, 0, W, h);
  const lo = Math.min(...H.map(p => p.v)), hi = Math.max(...H.map(p => p.v)), pad = (hi - lo) * .15 || hi * .1 || 1, a = Math.max(0, lo - pad), b = hi + pad, t = p => new Date(p.d + 'T12:00').getTime(), t0 = t(H[0]), t1 = t(H[H.length - 1]) || 1;
  g.fillStyle = '#33275c'; for (let i = 1; i < 4; i++) for (let x = 0; x < W; x += 3) g.fillRect(x, Math.round(h * i / 4), 1, 1);
  const X = p => H.length < 2 ? W >> 1 : Math.round(4 + (t(p) - t0) / (t1 - t0) * (W - 9)), Y = p => Math.round(h - 5 - (p.v - a) / (b - a) * (h - 11)); let y = Y(H[0]);
  for (let i = 0; i < H.length - 1; i++) { const x0 = X(H[i]), x1 = X(H[i + 1]), y0 = Y(H[i]), y1 = Y(H[i + 1]); for (let x = x0; x <= x1; x++) { const n = Math.round(y0 + (y1 - y0) * (x - x0) / Math.max(1, x1 - x0)); g.fillStyle = '#1f5a66'; g.fillRect(x, n, 1, h - n); g.fillStyle = '#7ff0dd'; g.fillRect(x, Math.min(y, n), 1, Math.max(2, Math.abs(y - n) + 1)); y = n; } }
  const e = H[H.length - 1]; g.fillStyle = '#ffe27a'; g.fillRect(X(e) - 2, Y(e) - 2, 5, 5);
}

/* ---------- the buddy: hatches at 3 cards, grows at 10, 30 and 100 ---------- */
const TINT = { Fire: ['#f2683c', '#ffb36b', '#a93426'], Water: ['#3f8fe0', '#9bd6ff', '#25539c'], Grass: ['#4fa85a', '#b5e07f', '#2b6a42'], Lightning: ['#efbb2e', '#fff0a0', '#a87413'], Psychic: ['#b05fd0', '#f0b6f2', '#6d3490'], Fighting: ['#c0703f', '#f0bd8a', '#7a3f22'], Darkness: ['#4a4f78', '#949bcc', '#282b4a'], Metal: ['#8494a6', '#d5e0ea', '#4d5a69'], Dragon: ['#b79a32', '#f0e08c', '#6e5a17'], Fairy: ['#ea77a8', '#ffc7de', '#a13f6d'], Colorless: ['#b9a894', '#f2e7d6', '#756552'] };
const pal = (() => {
  const STEP = [0, 3, 10, 30, 100], TITLE = ['Egg', 'Hatchling', 'Youngster', 'Full grown', 'Legend'];
  const total = () => cards.reduce((a, c) => a + c.qty, 0), stage = n => STEP.filter(x => n >= x).length - 1, egg = Beast.EGG.map(x => [...x]), fed = () => mem.get('pal', {}).fed || 0, points = () => total() + fed();
  const type = () => { const m = {}; for (const c of cards) if (TINT[c.type]) m[c.type] = (m[c.type] || 0) + c.qty; return Object.keys(m).sort((a, b) => m[b] - m[a])[0] || 'Water'; };
  let x = 2, hop = 0, heart = 0, live = false, box = null;
  const shape = (s, pose, z) => s ? Beast.sculpt(s, pose, z) : { N: egg, W: 14, H: 15, mx: 7, my: 8, hx: 7, hy: 2 };
  function paint(g, X, Y, s, dir, { t = type(), dark = false, z = 1, ...pose } = {}) {
    const o = shape(s, pose, z), [b, l, d] = TINT[t] || TINT.Water, gold = s === 4, C = { k: '#1a1033', b, l, d, g: gold ? '#ffe27a' : '#7ff0dd', G: gold ? '#d98f2a' : '#2f9f9c', r: '#e23d5b', R: '#97203f', y: '#fff3d6', w: '#fff', m: '#5a1230', t: '#ff8197', e: '#ffe27a', a: '#8fdcff' }; if (t === 'Fighting' || t === 'Fire') { C.r = '#3553b8'; C.R = '#1f3078'; } X = Math.round(X); Y = Math.round(Y) - o.H;
    for (let j = 0; j < o.H; j++) for (let i = 0; i < o.W; i++) { const c = o.N[j][i]; if (c === '.') continue; g.fillStyle = dark ? '#fff' : C[c]; g.fillRect(X + (dir > 0 ? i : o.W - 1 - i), Y + j, 1, 1); } return o;
  }
  const now = () => Math.max(stage(points()), mem.get('pal', {}).stage || 0);
  function draw(g, o) {
    if (!live || !cards.length && !now()) { box = null; return; } const s = now(), z = .74, w = shape(s, {}, z).W; let y = o.floor + 1, h = 15;
    if (!s) { x = 6; const wob = o.f % 40 < 8 ? (o.f % 2 ? 1 : -1) : 0; paint(g, x + wob, y, 0, 1); }
    else {
      const goal = Math.max(-2, Math.min(o.W - 40 - w, o.bx + (o.dir > 0 ? -w - 1 : 16))), dx = goal - x, go = Math.abs(dx) > 1.5 && !tk; if (!tk && !go && !o.party && !still.matches && $('view').hidden && $('sheet').hidden && --rest < 0) trick(true); if (o.party) tk = null; if (go) x += Math.max(-1.6, Math.min(1.6, dx)); if (hop) hop--; if (o.party) y -= Math.round(Math.abs(Math.cos(o.f * .55)) * 9); y -= hop ? Math.round(Math.sin(hop / 7 * Math.PI) * 8) : 0;
      specks(g); if (tk) { const p = perform(g, o, w, s, y, z), O = { z, eye: (o.f + 17) % 41 < 2 ? 'shut' : 'cool', sway: (o.f >> 2) % 3 - 1, ...p.o }, X = Math.round(x + p.x), Y = Math.round(y + p.y); h = shape(s, {}, z).H; if (p.turn) { g.save(); g.translate(X + Math.round(w / 2), Y - Math.round(h / 2)); g.rotate(-p.turn * Math.PI / 2 * p.dir); paint(g, -Math.round(w / 2), Math.round(h / 2), s, p.dir, O); g.restore(); } else paint(g, X, Y, s, p.dir, O); }
      else h = paint(g, x, y, s, go ? Math.sign(dx) : o.dir, { z, eye: (o.f + 17) % 41 < 2 ? 'shut' : hop || o.party ? 'happy' : 'cool', mouth: o.party && o.f % 8 < 4 ? .8 : 0, step: o.party ? 1 + (o.f >> 1) % 2 : go ? 1 + (o.step >> 1) % 2 : 0, sway: (o.f >> 2) % 3 - 1 }).H;
      if (s === 4 && o.f % 3 === 0) { g.fillStyle = '#fff3a8'; g.fillRect(Math.round(x + (o.f * 7) % w), Math.round(y - h + (o.f * 5) % h), 1, 1); }
    }
    if (heart) { heart--; const hx = Math.round(x + w / 2 - 2), hy = Math.round(y - h - 8 + heart * .4); g.fillStyle = '#ff5d6c'; for (const [a, b, c] of [[0, 0, 2], [3, 0, 2], [0, 1, 5], [1, 2, 3], [2, 3, 1]]) g.fillRect(hx + a, hy + b, c, 1); }
    box = { x, y: y - h, w, h };
  }
  /* ---- things he does at home: one per tap, never the same twice in a row, and now and then by himself ---- */
  const TRICKS = { flip: 16, breath: 22, nap: 46, tail: 26, dig: 34, sing: 34, snow: 30, scare: 20, fetch: 54, hiccup: 28, dance: 30, howl: 26 }; let tk = null, bag = [], rest = 160, tp = [];
  function trick(quiet) { if (!now()) return; if (!bag.length) { bag = Object.keys(TRICKS).sort(() => Math.random() - .5); if (tk && bag[0] === tk.k) bag.push(bag.shift()); } const k = bag.shift(); tk = { k, t: 0, n: TRICKS[k] }; rest = 130 + Math.random() * 160 | 0; if (quiet) return; const T = { flip: [[523, 0], [784, .08], [1047, .16]], breath: [[180, 0, .25], [120, .1, .3]], nap: [[330, 0, .2], [262, .25, .3]], tail: [[660, 0, .04], [700, .08, .04], [740, .16, .04], [780, .24, .04]], dig: [[140, 0, .05], [150, .12, .05], [140, .24, .05], [880, .5, .1]], sing: [[523, 0, .14], [659, .16, .14], [784, .32, .14], [659, .48, .2]], snow: [[1175, 0, .05], [988, .1, .05]], scare: [[1400, 0, .06], [1700, .07, .09]], fetch: [[392, 0, .06], [523, .08, .06]], hiccup: [[700, 0, .04], [760, .7, .04], [720, 1.4, .04]], dance: [[392, 0, .08], [392, .14, .08], [523, .28, .08], [392, .42, .08], [587, .56, .12]], howl: [[392, 0, .2], [587, .15, .6]] }; setTimeout(() => beep(T[k], .1, 'triangle', .07), 120); }
  /* returns how to pose him in this frame and draws what belongs to the trick */
  function perform(g, o, w, s, y, z) {
    const k = tk.k, t = tk.t++, n = tk.n, u = t / n, h = shape(s, {}, z).H, P = { x: 0, y: 0, dir: o.dir, o: {}, turn: 0 }, B = (c, a, b, d, e) => { g.fillStyle = c; g.fillRect(Math.round(a), Math.round(b), d, e); }, d = o.dir, mx = x + (d > 0 ? w : 0), cx = x + w / 2, my = y - h * .6, any = L => L[Math.random() * L.length | 0], add = (X, Y, a, b, c, l, e = {}) => tp.push({ x: X, y: Y, a, b, c, l, ...e });
    if (k === 'flip') { if (t > 2 && t < 13) { P.y = -Math.sin((t - 2) / 11 * Math.PI) * 17; P.turn = Math.floor((t - 2) / 11 * 4) % 4; } P.o.eye = 'happy'; P.o.duck = t < 3 || t > 12 ? 4 : 0; if (t === 13) for (let i = 0; i < 8; i++) add(cx, y - 1, (i - 3.5) * .5, -.6, '#fff', 7); }
    if (k === 'breath') { const A = AIR[type()] || AIR.Colorless; P.o.mouth = t > 3 && t < 19 ? 1 : 0; P.o.duck = t < 4 ? 3 : 0; if (t > 4 && t < 18) for (let i = 0; i < 4; i++) add(mx, my + 2, d * (1.4 + Math.random() * 2), (Math.random() - .6) * .9, any(A.c), 9 + Math.random() * 5, { n: 1 + i % 2 }); }
    if (k === 'nap') { P.o.eye = 'shut'; P.o.duck = 7; P.o.sway = 0; if (t % 11 === 6) add(mx - d * 2, my - 3, d * .25, -.45, '#fff', 20, { z: 1 }); if (t > n - 5) { P.o.eye = 'wide'; P.o.duck = 0; P.y = -3; } }
    if (k === 'tail') { P.dir = t % 4 < 2 ? 1 : -1; P.x = Math.sin(t * .8) * 6; P.o.step = 1 + t % 2; P.o.mouth = .5; if (t > n - 6) { P.dir = d; P.x = 0; P.o.step = 0; P.o.mouth = 0; P.o.eye = 'happy'; for (let i = 0; i < 2; i++) B('#ffe27a', cx + Math.cos(t + i * 3) * 8, y - h - 2 + Math.sin(t + i * 3) * 2, 2, 2); } }
    if (k === 'dig') { if (t < 22) { P.o.duck = 5; P.o.step = 1 + t % 2; for (let i = 0; i < 2; i++) add(mx - d * 4, y - 2, -d * (1 + Math.random() * 1.4), -1.4 - Math.random(), i ? '#f4f0ff' : '#b8c4e0', 13, { f: .17 }); } else { P.o.eye = 'happy'; P.y = t % 6 < 3 ? -2 : 0; const Y = y - h - 9; B('#a4662a', cx - 3, Y - 1, 7, 7); B('#ffe27a', cx - 2, Y - 1, 5, 7); B('#ffe27a', cx - 3, Y, 7, 5); B('#fff3a8', cx - 1, Y + 1, 1, 4); } }
    if (k === 'sing') { P.o.mouth = t % 8 < 5 ? .7 : 0; P.o.eye = 'happy'; P.o.sway = t % 8 < 4 ? 2 : -2; if (t % 6 === 1) add(mx, my - 4, d * .5, -.6, any(['#ffe27a', '#7ff0dd', '#ff9ab8']), 18, { note: 1 }); }
    if (k === 'snow') { const q = t % 10; P.y = q < 6 ? -Math.sin(q / 6 * Math.PI) * 9 : 0; P.o.mouth = q < 5 ? 1 : 0; P.o.eye = q > 6 ? 'happy' : 'wide'; if (q < 4) B('#fff', mx + d * 2, my - 9 + q * 2, 2, 2); }
    if (k === 'scare') { P.o.eye = 'wide'; if (t < 8) P.y = -Math.sin(t / 8 * Math.PI) * 14; else P.x = t % 2 ? 1 : -1; if (t < 14) { B('#ff5d6c', cx, y - h - 13 + P.y, 2, 6); B('#ff5d6c', cx, y - h - 5 + P.y, 2, 2); } }
    if (k === 'fetch') { const far = x + w + 6, a = t < 18 ? t / 18 : t < 26 ? 1 : Math.max(0, 1 - (t - 26) / 18); P.x = -far * a; P.dir = t < 22 ? -1 : 1; P.o.step = a > 0 && a < 1 ? 1 + t % 2 : 0; P.y = P.o.step === 1 ? -1 : 0; if (t > 24) { P.o.mouth = .3; const X = x + P.x + w - 1, C = TINT[type()] || TINT.Water; if (t < n - 2) { B('#1a1033', X - 1, my - 3, 9, 12); B('#fff3d6', X, my - 2, 7, 10); B(C[0], X + 1, my - 1, 5, 5); } if (t > 44) { P.o.eye = 'happy'; P.o.sway = t % 2 ? 2 : -2; } } }
    if (k === 'hiccup') { const q = t % 9; if (q < 2) { P.y = -4; P.o.eye = 'wide'; P.o.mouth = .5; } if (q === 1) add(mx, my, d * .5, -.5, '#8fdcff', 16, { ring: 1 }); }
    if (k === 'dance') { P.x = [0, 3, 0, -3][(t >> 1) % 4]; P.y = t % 4 < 2 ? -3 : 0; P.dir = (t >> 3) % 2 ? -d : d; P.o.step = 1 + (t >> 1) % 2; P.o.eye = 'happy'; if (t % 7 === 0) add(cx, y - h, (Math.random() - .5), -.6, any(['#ffe27a', '#7ff0dd', '#ff9ab8']), 16, { note: 1 }); }
    if (k === 'howl') { P.o.mouth = t > 4 && t < 22 ? .9 : 0; P.o.eye = 'shut'; if (t > 5 && t < 21) { const r = (t - 5) % 6; g.strokeStyle = '#ffffffb0'; g.lineWidth = 1; g.beginPath(); g.arc(mx + d * 2, my - 2, 4 + r * 3, d > 0 ? -1.3 : Math.PI - .1, d > 0 ? .1 : Math.PI + 1.3); g.stroke(); } }
    if (tk.t >= n) tk = null; return P;
  }
  function specks(g) { const B = (c, a, b, d, e) => { g.fillStyle = c; g.fillRect(Math.round(a), Math.round(b), d, e); }; tp = tp.filter(p => p.l-- > 0); for (const p of tp) { p.x += p.a; p.y += p.b; if (p.f) p.b += p.f; if (p.z) { B(p.c, p.x, p.y, 4, 1); B(p.c, p.x + 2, p.y + 1, 1, 1); B(p.c, p.x + 1, p.y + 2, 1, 1); B(p.c, p.x, p.y + 3, 4, 1); } else if (p.note) { B(p.c, p.x + 2, p.y - 5, 1, 6); B(p.c, p.x, p.y, 3, 2); B(p.c, p.x + 3, p.y - 5, 2, 2); } else if (p.ring) { B(p.c, p.x, p.y - 1, 3, 1); B(p.c, p.x, p.y + 3, 3, 1); B(p.c, p.x - 1, p.y, 1, 3); B(p.c, p.x + 3, p.y, 1, 3); B('#fff', p.x, p.y, 1, 1); } else B(p.c, p.x, p.y, p.n || 1, p.n || 1); } }
  function hit(px, py) { if (!box || px < box.x - 3 || px > box.x + box.w + 3 || py < box.y - 4 || py > box.y + box.h + 3) return false; hop = 7; heart = 14; beep(now() ? [[880, 0, .06], [1175, .07, .1]] : [[240, 0, .05], [300, .08, .05]], .1, 'triangle', .07); trick(); return true; }
  const name = () => mem.get('pal', {}).name || 'Dave';
  function open() {
    if (!$('sheet').hidden) return; relink = null; shot = null; const n = points(), s = now(), next = STEP[s + 1], left = Math.max(1, next - n);
    $('slip').innerHTML = `<div class="palbox"><canvas width="74" height="50"></canvas></div><h2>${s ? esc(name()) : 'A mystery egg'}</h2><p>${s ? TITLE[s] + ', ' + type() + ' type. ' : 'Something is moving in there. '}${next ? `${left} more ${left === 1 ? 'card' : 'cards'} until it ${s ? 'grows' : 'hatches'}.` : 'It cannot get any bigger. Well done.'} ${s ? 'Its color follows the type you collect most.' : ''}${fed() ? ` It ate ${fed()} ${fed() === 1 ? 'card' : 'cards'}.` : ''}</p>${s ? '<form class="sf" id="pf"><input id="pn" maxlength="16" placeholder="Dave" aria-label="Name of your buddy" autocomplete="off" autocapitalize="words"><button class="btn or">Save</button></form>' : ''}<div class="stack">${s ? '<button class="btn" id="pp">Pet him</button>' : ''}<button class="btn" id="pr">Play a game</button><button class="btn" id="ps">Next to my cards: ${mem.get('pal', {}).show === false ? 'hidden' : 'shown'}</button><button class="btn wh" id="pc">Close</button></div>`;
    $('sheet').hidden = false; const cv = $('slip').querySelector('canvas'), g = cv.getContext('2d'); let f = 0, jump = 0, love = 0;
    const iv = setInterval(() => { if (!cv.isConnected || $('sheet').hidden) { clearInterval(iv); return; } f++; if (jump) jump--; if (love) love--; g.clearRect(0, 0, 74, 50); const w = shape(s, {}, 1).W, y = 46 - (jump ? Math.round(Math.sin(jump / 7 * Math.PI) * 4) : 0); g.fillStyle = '#3b2f66'; g.fillRect(10, 46, 54, 1); paint(g, (74 - w) / 2 + (!s && f % 20 < 6 ? f % 2 : 0), y, s, 1, { eye: love ? 'happy' : f % 30 < 2 ? 'shut' : 'cool', sway: (f >> 1) % 3 - 1 }); if (love) { g.fillStyle = '#ff5d6c'; for (const [a, b, c] of [[0, 0, 2], [3, 0, 2], [0, 1, 5], [1, 2, 3], [2, 3, 1]]) { g.fillRect(8 + a, 8 + love / 2 + b, c, 1); g.fillRect(60 + a, 11 + love / 2 + b, c, 1); } } }, 110);
    $('pr').onclick = () => { closeSlip(); desk.open(); }; $('pc').onclick = closeSlip; $('ps').onclick = () => { const v = mem.get('pal', {}).show === false; mem.set('pal', { ...mem.get('pal', {}), show: v }); $('ps').textContent = 'Next to my cards: ' + (v ? 'shown' : 'hidden'); }; if (!s) return; $('pn').value = mem.get('pal', {}).name || '';
    $('pp').onclick = () => { jump = 7; love = 12; beep([[880, 0, .06], [1175, .07, .06], [1568, .14, .1]], .1, 'triangle', .07); };
    $('pf').onsubmit = e => { e.preventDefault(); mem.set('pal', { ...mem.get('pal', {}), name: $('pn').value.replace(/\s+/g, ' ').trim() }); closeSlip(); beep([[659, 0], [880, .08]]); };
  }
  /* a short scene when it hatches or grows */
  function grown() {
    const s = stage(points()), was = mem.get('pal', {}).stage ?? 0; if (s <= was) return; mem.set('pal', { ...mem.get('pal', {}), stage: s });
    return new Promise(done => {
      const el = $('gift'), cv = el.querySelector('canvas'), g = cv.getContext('2d'), Z = 5; el.hidden = false; el.classList.remove('out'); const W = cv.width = Math.ceil(innerWidth / Z), H = cv.height = Math.ceil(el.clientHeight / Z), h2 = el.querySelector('h2'), p = el.querySelector('p'); h2.textContent = was ? 'What is happening?' : 'The egg is moving!'; p.textContent = '';
      let f = 0, last = 0, on = true, bits = []; const FLIP = still.matches ? 1 : 34, fin = () => { if (!on || f < FLIP + 8) return; on = false; el.onclick = null; el.classList.add('out'); setTimeout(() => { el.hidden = true; el.classList.remove('out'); done(); }, 380); }; el.onclick = fin; beep([[220, 0], [262, .4], [330, .8], [392, 1.2], [494, 1.6], [587, 1.9]], .16, 'triangle', .07);
      (function loop(t) { if (!on) return; requestAnimationFrame(loop); if (t - last < 70) return; last = t; f++; const cy = Math.round(H * .62), fl = f === FLIP;
        g.fillStyle = '#27174f'; g.fillRect(0, 0, W, H); g.fillStyle = f > FLIP ? '#4a2f80' : '#33215f'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + f * .03; g.beginPath(); g.moveTo(W / 2, cy - 8); g.lineTo(W / 2 + Math.cos(a) * 200, cy + Math.sin(a) * 200); g.lineTo(W / 2 + Math.cos(a + .26) * 200, cy + Math.sin(a + .26) * 200); g.fill(); }
        if (fl) { for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283, v = .6 + Math.random() * 2.2; bits.push({ x: W / 2, y: cy - 8, a: Math.cos(a) * v, b: Math.sin(a) * v - .8, c: ['#ffe27a', '#fff', ...TINT[type()]][i % 5] }); } h2.textContent = was ? `${name()} grew!` : 'It hatched!'; p.textContent = TITLE[s]; beep(WIN); navigator.vibrate?.([40, 60, 40]); }
        const cur2 = f < FLIP ? was : s, w = shape(cur2, {}, 1).W, sh = f < FLIP ? Math.round(Math.sin(f * 1.7) * (f / FLIP) * 2) : 0, y = cy - (f > FLIP && f % 14 < 5 ? 3 : 0); g.fillStyle = '#1a1033'; g.fillRect(Math.round(W / 2 - w / 2), cy, w, 1);
        paint(g, W / 2 - w / 2 + sh, y, cur2, 1, { dark: Math.abs(f - FLIP) < 4, eye: f > FLIP && f % 20 < 10 ? 'happy' : 'cool', mouth: f > FLIP + 4 && f % 24 < 9 ? 1 : 0, sway: (f >> 1) % 3 - 1 }); bits = bits.filter(b => b.y < H); for (const b of bits) { b.x += b.a; b.y += b.b; b.b += .09; g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), 1, 1); } if (f > FLIP + 42) fin(); })(performance.now());
    });
  }
  return { draw, hit, grown, open, type, now, shape, name, ate: n => mem.set('pal', { ...mem.get('pal', {}), fed: Math.max(0, fed() + n) }), start() { live = true; if (mem.get('pal', {}).stage == null) mem.set('pal', { ...mem.get('pal', {}), stage: stage(total()) }); }, paint, stage };
})();

/* ---------- living cards: tilt, foil, and air that fits the type ---------- */
const AIR = { Fire: { c: ['#ffe27a', '#ff9a3d', '#f2502c'], vy: -1.1, sway: .5, n: 26, big: 2 }, Water: { c: ['#bfeaff', '#6cc4ff', '#fff'], vy: -.6, sway: .6, n: 20, ring: 1 }, Grass: { c: ['#8fd45a', '#4fa85a', '#d6f07f'], vy: .55, sway: 1.1, n: 18, leaf: 1 }, Lightning: { c: ['#fff6b0', '#ffe03d'], vy: 0, sway: 0, n: 5, bolt: 1 }, Psychic: { c: ['#f0b6f2', '#b05fd0', '#fff'], vy: -.3, sway: 1.3, n: 20 }, Fighting: { c: ['#f0bd8a', '#c0703f'], vy: -.25, sway: .3, n: 22 }, Darkness: { c: ['#0f1024', '#4a4f78', '#7f5fb0'], vy: -.5, sway: .9, n: 26, big: 3 }, Metal: { c: ['#fff', '#d5e0ea'], vy: 0, sway: 0, n: 9, star: 1 }, Dragon: { c: ['#f0e08c', '#5dc8ff', '#ff9a3d'], vy: -.7, sway: 1.2, n: 24 }, Fairy: { c: ['#ffc7de', '#ff8fbd', '#fff'], vy: -.3, sway: .8, n: 12, star: 1 }, Colorless: { c: ['#fff', '#f2e7d6'], vy: .35, sway: .9, n: 16 } };
/* the back of a card in the app: our own design, with its facts */
function rear(c) {
  const d = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), p = price(c), rk = p == null ? 0 : 1 + cards.filter(x => (price(x) || 0) > p).length, df = c.first > 0 && c.own == null && market(c) != null ? market(c) - c.first : 0;
  const F = [['Set', c.set], ['Number', c.no && c.no + (c.of ? '/' + c.of : '')], ['Type', c.type], ['Rarity', c.rar === 'None' ? '' : c.rar], ['Added', c.added > 1e11 ? d(c.added) : ''], ['When added', c.first ? money(c.first) : ''], ['Now', p == null ? '' : money(p)]].filter(x => x[1]);
  return `<div><h3>${esc(c.name)}</h3><dl>${F.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl><em>${rk === 1 && cards.length > 1 ? 'Your most valuable card!' : rk && rk < 4 && cards.length > 5 ? `Number ${rk} in your collection` : df > .5 ? `Up ${money(df)} since you got it` : c.qty > 1 ? `You own ${c.qty} of these` : 'Part of your collection'}</em></div>`;
}

/* ---------- how the buddy reacts ---------- */
const MOOD = {
  Fire: ['burn', ['Hot, hot, hot!', 'My leaves are smoking!', 'Who brought marshmallows?']], Water: ['splash', ['Hey, I just dried off!', 'Splash!', 'I forgot my towel.']], Grass: ['sneeze', ['Ah... ah... ACHOO!', 'Pollen. Every time.', 'Smells like home.']], Lightning: ['zap', ['Bzzzt!', 'My hair! I mean, leaves!', 'Do that again. No, wait.']],
  Psychic: ['float', ['Whoa... I am floating.', 'It is reading my mind.', 'Everything is purple.']], Fighting: ['box', ['Come on! Left, right!', 'I could take this one.', 'One, two, duck!']], Darkness: ['hide', ['Is it gone yet?', 'I am not scared. You are.', 'Who turned off the light?']], Metal: ['clang', ['Bonk. Solid.', 'Ow. That is steel.', 'I can see my face in it.']],
  Dragon: ['awe', ['Whoa. Respect.', 'It is so big!', 'Nobody move.']], Fairy: ['love', ['So sparkly!', 'Can we keep it?', 'My heart!']], Colorless: ['wave', ['Oh, hi there!', 'I like this one.', 'You look friendly.']], Trainer: ['wave', ['Yes, coach!', 'Ready when you are.', 'Teach me something.']], Energy: ['zap', ['Full power!', 'I feel ten feet tall.', 'Charging...']],
  rich: ['coins', ['WE ARE RICH!', 'Do not bend it!', 'Put it in a safe. Now.']], cheap: ['yawn', ['Cute. We buy gum with it.', 'It is about the memories.', 'Not every card is a jackpot.']], same: ['love', ['That is my type!', 'We could be cousins!', 'Best color, obviously.']], egg: ['egg', ['...', '*knock knock*', '...?']]
};
const moodOf = c => { if (!pal.now()) return 'egg'; const p = price(c); if (p >= 50) return 'rich'; if (p != null && p < .25) return 'cheap'; return MOOD[c.type] ? c.type : 'Colorless'; };
/* one actor on a 76 by 56 stage, looking left at the card's name */
function actor(cv, act) {
  const g = cv.getContext('2d'), s = pal.now(), big = pal.shape(s, {}, 1), w = big.W, h = big.H, B = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), a, b); }, bits = [], GY = 53, C = 38; let t = 0;
  const face = o => [C + w / 2 - o.mx, GY - h + o.my];
  return () => {
    t++; g.clearRect(0, 0, 76, 56); let x = C - w / 2, y = GY, sink = 0; const o = { eye: t % 34 < 2 ? 'shut' : 'cool', sway: (t >> 1) % 3 - 1, step: 0, mouth: 0, duck: 0 }, go = t < 46, [mx, my] = face(big);
    const puff = (n, c, vy, sp = 1) => { for (let i = 0; i < n; i++) bits.push({ x: C + (Math.random() - .5) * w * .8, y: GY - h * .5 + (Math.random() - .5) * h * .5, a: (Math.random() - .5) * sp, b: vy * (.6 + Math.random() * .8), l: 16 + Math.random() * 10, c: c[i % c.length] }); };
    if (act === 'burn') { if (go) { y -= Math.abs(Math.sin(t * .7)) * 7; x += Math.sin(t * .9) * 3; o.step = 1 + t % 2; o.eye = 'wide'; o.mouth = .7; if (t % 2) puff(2, ['#ff9a3d', '#ffe27a', '#f2502c'], -1.1); } else if (t % 60 < 14) { /* then he breathes it back out */ o.mouth = 1; bits.push({ x: mx, y: my, a: -2 - Math.random(), b: (Math.random() - .5) * .9, l: 14, c: ['#ffe27a', '#ff9a3d', '#f2502c'][t % 3], n: 3 }); } }
    if (act === 'splash') { if (t < 11) for (const d of [-9, 0, 9]) B('#6cc4ff', C + d, t * 3 - 6, 3, 6); if (t === 11) for (let i = 0; i < 24; i++) bits.push({ x: C, y: GY - h * .8, a: (Math.random() - .5) * 5, b: -Math.random() * 2.6, l: 20, c: i % 2 ? '#6cc4ff' : '#fff', f: .24 }); if (t > 11 && go) { x += t % 2 ? 2 : -2; o.eye = 'shut'; o.sway = t % 2 ? 2 : -2; if (t % 3 === 0) puff(3, ['#bfeaff'], -.6, 4); } else if (!go) { o.eye = t % 34 < 2 ? 'shut' : 'cool'; if (t % 14 === 0) bits.push({ x: C, y: GY - 8, a: 0, b: .5, l: 10, c: '#6cc4ff' }); } }
    if (act === 'sneeze') { const k = t % 74; if (k < 22) { x += k * .2; o.eye = k > 8 ? 'shut' : 'cool'; o.mouth = Math.min(1, k / 20); } if (k >= 22 && k < 27) { x -= 7; o.eye = 'shut'; o.mouth = .8; o.duck = 2; } if (k === 22) for (let i = 0; i < 24; i++) bits.push({ x: mx - 6, y: my, a: -1.4 - Math.random() * 2.6, b: (Math.random() - .5) * 1.7, l: 22, c: ['#8fd45a', '#4fa85a', '#d6f07f'][i % 3] }); }
    if (act === 'zap') { if (t < 32) { o.dark = t % 4 < 2; o.eye = 'wide'; o.mouth = 1; x += t % 2 ? 1 : -1; for (const sx of [x - 3, x + w]) { let q = sx, r = GY - h + (t % 4); for (let i = 0; i < 8; i++) { B(t % 2 ? '#fff6b0' : '#ffe03d', q, r, 1, 4); r += 4; q += (i + t) % 2 ? 3 : -3; } } } else if (t % 9 === 0) puff(2, ['#8d8aa3', '#ffe03d'], -.6, .8); }
    if (act === 'float') { y -= Math.min(9, t * .35) + Math.sin(t * .14) * 2; o.eye = t % 60 < 34 ? 'happy' : 'wide'; for (let i = 0; i < 7; i++) { const a = t * .12 + i * .898; B(i % 2 ? '#f0b6f2' : '#b05fd0', C + Math.cos(a) * (w * .62), y - h * .45 + Math.sin(a) * 8, 2, 2); } }
    if (act === 'box') { const k = t % 14; x -= k < 5 ? k * 2 : Math.max(0, 14 - k); o.step = k < 7 ? 1 : 2; o.mouth = k < 5 ? 1 : 0; if (k === 4) for (let i = 0; i < 6; i++) bits.push({ x: mx - 9, y: my + 2, a: -Math.random() * 1.8, b: (Math.random() - .5) * 2, l: 9, c: i % 2 ? '#fff' : '#ffe27a' }); if (k > 2 && k < 7) for (let i = 0; i < 3; i++) B('#fff', mx - 15 - i * 2, my - 5 + i * 4, 5, 1); }
    if (act === 'hide') { const k = t % 90; sink = k < 12 ? k * h / 15 : k < 52 ? h * .8 : Math.max(0, h * .8 - (k - 52) * h / 12); o.eye = 'wide'; y += sink; if (k > 16 && k < 48) x += k % 10 < 5 ? 0 : 1; }
    if (act === 'clang') { if (t < 7) x -= 7 - t; o.eye = go ? 'shut' : o.eye; if (go) for (let i = 0; i < 3; i++) { const a = t * .2 + i * 2.094, X = mx + 8 + Math.cos(a) * 11, Y = GY - h - 1 + Math.sin(a) * 3; B('#fff', X - 1, Y, 3, 1); B('#ffe27a', X, Y - 1, 1, 3); } }
    if (act === 'awe') { if (t < 12) { x += Math.min(7, t); y -= Math.sin(t / 12 * Math.PI) * 7; } else x += 7; o.eye = go ? 'wide' : o.eye; o.duck = t > 14 && t % 40 < 22 ? 4 : 0; if (t < 34) { B('#e23d5b', mx - 6, GY - h, 3, 8); B('#e23d5b', mx - 6, GY - h + 10, 3, 3); } }
    if (act === 'love' || act === 'coins') { const j = go || t % 60 < 22; y -= j ? Math.abs(Math.sin(t * .35)) * (act === 'coins' ? 9 : 5) : 0; o.eye = 'happy'; o.mouth = j ? .7 : 0; o.step = j ? 1 + (t >> 2) % 2 : 0; }
    if (act === 'love' && t % 7 === 0) bits.push({ x: C + (Math.random() - .5) * w, y: GY - h * .8, a: 0, b: -.6, l: 26, c: '#ff5d6c', heart: 1 });
    if (act === 'coins' && (go ? t % 2 : t % 6 === 0)) bits.push({ x: Math.random() * 72, y: -2, a: 0, b: 1.3 + Math.random(), l: 46, c: Math.random() < .5 ? '#ffe27a' : '#ffbd3d', coin: 1 });
    if (act === 'yawn') { const k = t % 80; o.mouth = k < 26 ? Math.sin(k / 26 * Math.PI) : 0; o.eye = 'shut'; if (k > 30 && k % 14 === 0) bits.push({ x: mx - 2, y: my - 10, a: -.25, b: -.4, l: 30, z: 1, c: '#1a1033' }); }
    if (act === 'wave') { const k = t % 66; y -= k < 18 ? Math.abs(Math.sin(k * .35)) * 6 : 0; o.eye = k < 34 ? 'happy' : o.eye; o.mouth = k > 18 && k < 34 ? .6 : 0; o.sway = k < 34 ? (k % 4 < 2 ? 2 : -2) : o.sway; }
    if (act === 'walk') { o.step = 1 + (t >> 1) % 2; y -= t % 4 < 2 ? 1 : 0; }
    if (act === 'peer') { const k = t % 46; o.duck = k < 6 ? k * .8 : 5; o.eye = k > 38 ? 'shut' : 'wide'; o.sway = t % 8 < 4 ? 1 : -1; x -= k > 14 && k < 26 ? 3 : 0; }
    if (act === 'look') { o.mouth = .3; o.sway = t % 10 < 5 ? 1 : -1; o.eye = t % 26 < 2 ? 'shut' : t % 52 < 26 ? 'wide' : 'cool'; }
    if (act === 'carry') { o.mouth = .3; o.step = 1 + (t >> 1) % 2; }
    if (act === 'nap') { o.eye = 'shut'; o.duck = 7; o.sway = 0; if (t % 14 === 5) bits.push({ x: mx - 2, y: my - 6, a: -.25, b: -.45, l: 30, z: 1, c: '#1a1033' }); }
    if (act === 'dance') { x += [0, 4, 0, -4][(t >> 1) % 4]; y -= t % 4 < 2 ? 4 : 0; o.step = 1 + (t >> 1) % 2; o.eye = 'happy'; o.sway = t % 4 < 2 ? 2 : -2; if (t % 7 === 0) bits.push({ x: C + (Math.random() - .5) * w, y: GY - h, a: (Math.random() - .5) * .8, b: -.6, l: 20, note: 1, c: ['#e23d5b', '#3fb8b0', '#d98f2a'][t % 3] }); }
    if (act === 'polish') { x += Math.sin(t * .9) * 5; o.duck = 4; o.step = 1 + (t >> 1) % 2; o.eye = 'happy'; const X = mx - 5 + Math.sin(t * .9) * 5; B('#1a1033', X - 1, GY - 6, 11, 6); B('#fff', X, GY - 5, 9, 4); B('#7ff0dd', X, GY - 3, 9, 1); if (t % 5 === 0) bits.push({ x: X + Math.random() * 12 - 4, y: GY - 6 - Math.random() * 12, a: 0, b: -.3, l: 10, star: 1, c: t % 2 ? '#ffe27a' : '#fff' }); }
    if (act === 'photo') { const k = t % 30; o.eye = k > 12 && k < 18 ? 'shut' : 'cool'; o.duck = k < 14 ? 3 : 0; const X = mx - 11, Y = my - 5 + o.duck; B('#1a1033', X - 1, Y - 1, 15, 11); B('#5b6fd0', X, Y, 13, 9); B('#e23d5b', X + 9, Y - 3, 3, 3); B('#fff3d6', X, Y + 2, 7, 5); B('#1a1033', X + 1, Y + 3, 4, 3); if (k === 13 || k === 14) { B('#fff', 0, 0, X, 56); } }
    if (act === 'hang') { y += t % 8 < 4 ? 1 : 0; o.eye = 'wide'; o.step = 1 + (t >> 2) % 2; o.sway = t % 4 < 2 ? 2 : -2; if (t % 9 === 0) bits.push({ x: mx + 4, y: my - 5, a: .3, b: .5, l: 14, c: '#6cc4ff' }); }
    if (act === 'stretch') { o.duck = t % 24 < 12 ? 6 : 0; o.mouth = t % 24 > 12 && t % 24 < 20 ? .9 : 0; o.eye = t % 24 > 10 && t % 24 < 20 ? 'shut' : 'cool'; }
    if (act === 'march') { o.step = 1 + (t >> 1) % 2; o.eye = 'cool'; y -= t % 4 < 2 ? 2 : 0; }
    if (act === 'nod') { o.eye = 'happy'; o.duck = t % 8 < 4 ? 3 : 0; o.mouth = t % 8 < 4 ? .5 : 0; }
    if (act === 'rich2') { o.eye = 'happy'; o.mouth = .8; y -= Math.abs(Math.sin(t * .5)) * 6; }
    if (act === 'sit') { o.eye = t % 40 < 24 ? 'happy' : 'cool'; o.sway = t % 6 < 3 ? 2 : -2; }
    if (act === 'want') { o.mouth = .4 + cv.near * .6; o.eye = cv.near > .75 ? 'happy' : 'wide'; y -= cv.near > .4 ? Math.abs(Math.sin(t * .8)) * 5 : 0; o.step = cv.near > .4 ? 1 + t % 2 : 0; if (t % 8 === 0) bits.push({ x: mx, y: my + 3, a: 0, b: .8, l: 14, c: '#bfeaff' }); }
    if (act === 'dread') { o.eye = 'sad'; o.duck = 3; x += (t % 2 ? 1 : 0) + cv.near * 8; if (t % 7 === 0) bits.push({ x: mx + 3, y: my - 4, a: -.2, b: .9, l: 14, c: '#8fdcff' }); }
    if (act === 'egg') x += t % 22 < 9 ? (t % 2 ? 1 : -1) : 0;
    if (!['walk', 'sit', 'peer', 'nod', 'rich2', 'look', 'carry', 'nap', 'dance', 'polish', 'photo', 'hang', 'stretch', 'march'].includes(act)) g.fillStyle = '#0003', g.fillRect(Math.round(C - w * .4), GY, Math.round(w * .8), 1); pal.paint(g, x, y, s, -1, o); if (sink) g.clearRect(0, GY, 76, 4);
    for (let i = bits.length; i--;) { const b = bits[i]; b.x += b.a; b.y += b.b; if (b.f) b.b += b.f; if (--b.l < 0 || b.y > GY) { bits.splice(i, 1); continue; } if (b.heart) { for (const [p, q, n] of [[0, 0, 2], [3, 0, 2], [0, 1, 5], [1, 2, 3], [2, 3, 1]]) B(b.c, b.x + p, b.y + q, n, 1); } else if (b.z) { B(b.c, b.x, b.y, 5, 1); B(b.c, b.x + 3, b.y + 1, 1, 1); B(b.c, b.x + 2, b.y + 2, 1, 1); B(b.c, b.x + 1, b.y + 3, 1, 1); B(b.c, b.x, b.y + 4, 5, 1); } else if (b.note) { B('#fff', b.x - 1, b.y - 7, 7, 10); B(b.c, b.x + 2, b.y - 6, 1, 7); B(b.c, b.x, b.y, 3, 2); B(b.c, b.x + 3, b.y - 6, 2, 2); } else if (b.star) { B(b.c, b.x - 2, b.y, 5, 1); B(b.c, b.x, b.y - 2, 1, 5); } else if (b.coin) { B('#a4662a', b.x - 1, b.y, 6, 4); B(b.c, b.x, b.y - 1, 4, 6); B('#fff3a8', b.x + 1, b.y, 1, 3); } else B(b.c, b.x, b.y, b.n || 2, b.n || 2); }
  };
}

/* ---------- feeding: the card flies in, four bites, one burp ---------- */
const TASTE = { Fire: ['Spicy!', '#ff9a3d'], Water: ['Refreshing!', '#6cc4ff'], Grass: ['Tastes like salad.', '#8fd45a'], Lightning: ['It tingles!', '#ffe03d'], Psychic: ['I can taste colors.', '#f0b6f2'], Fighting: ['It fought back!', '#f0bd8a'], Darkness: ['Mmm. Licorice.', '#7f5fb0'], Metal: ['Crunchy!', '#d5e0ea'], Dragon: ['A royal meal.', '#f0e08c'], Fairy: ['So sweet!', '#ffc7de'], Colorless: ['Needs salt.', '#f2e7d6'], Trainer: ['Sorry, coach.', '#9fd0ff'], Energy: ['Wide awake now!', '#fff6b0'] };
const sadAbout = c => c.type && c.type === pal.type() ? 'kin' : price(c) != null && price(c) < 1 ? 'cheap' : '';
const SAD = { kin: [['But... that is family!', 'Not my cousin!', 'We grew up together!'], ['I will never forget you.', 'Tastes like home. Sadly.', 'Tell nobody about this.']], cheap: [['Is that all?', 'This? Really?', 'I was promised a holo.'], ['Tastes like cardboard.', 'Zero stars.', 'I am still hungry.']] };
/* a sad buddy and the chase play here, the other dinners are in feast.js */
function feast(c, eatenUp) {
  const how = sadAbout(c) || !pal.now() || still.matches ? 'chase' : feast.next || Dinner.pick(); feast.next = ''; feast.last = how; if (how !== 'chase') return Dinner.dine(c, eatenUp, how);
  return new Promise(async done => {
    const el = $('gift'), cv = el.querySelector('canvas'), g = cv.getContext('2d'), Z = 3; el.hidden = false; el.classList.remove('out'); const W = cv.width = Math.ceil(innerWidth / Z), H = cv.height = Math.ceil(el.clientHeight / Z), h2 = el.querySelector('h2'), p = el.querySelector('p'), v = price(c), hue = c.hue ?? 265, [line, col] = TASTE[c.type] || TASTE.Colorless, sad = sadAbout(c), any = L => L[Math.random() * L.length | 0]; h2.textContent = 'Snack time!'; p.textContent = c.name;
    /* the card as a small picture that bites are cut out of */
    const cw = Math.round(Math.min(W * .4, H * .2)), ch = Math.round(cw * 88 / 63), card = canvas(cw, ch), q = card.getContext('2d'); q.fillStyle = '#fff3d6'; q.fillRect(0, 0, cw, ch);
    const u = pic(c, 1); if (u) { const im = new Image(); im.src = u; try { await im.decode(); q.imageSmoothingQuality = 'high'; q.drawImage(smaller(toCv(im), cw), 1, 1, cw - 2, ch - 2); } catch {} } q.fillStyle = '#1a1033'; for (const [a, b, d, e] of [[0, 0, cw, 1], [0, ch - 1, cw, 1], [0, 0, 1, ch], [cw - 1, 0, 1, ch]]) q.fillRect(a, b, d, e);
    const s = pal.now(), ZZ = s === 1 ? 2.1 : s === 2 ? 1.75 : 1.5, body = pal.shape(s, {}, ZZ), gy = Math.round(H * .8), rest = Math.round(W * .66 - body.W / 2 + 6), bits = []; let f = 0, last = 0, on = true, eaten = 0, full = 0, bx = rest, dir = -1; const calm2 = still.matches;
    const crunch = () => { beep(sad ? [[170, 0, .07], [110, .07, .08]] : [[190, 0, .05], [120, .05, .05], [240, .1, .04], [90, .13, .06]], .06, 'sawtooth', .05); navigator.vibrate?.(30); };
    const bite = (x, y, r) => { q.globalCompositeOperation = 'destination-out'; for (const [a, b, d] of [[0, 0, 1], [-.3, -.85, .5], [-.55, .1, .55], [-.25, .9, .5]]) { q.beginPath(); q.arc(x + a * r, y + b * r, r * d, 0, 7); q.fill(); } q.globalCompositeOperation = 'source-over'; };
    const fin = () => { if (!on) return; on = false; ctl.off(); eatenUp(); el.classList.add('out'); setTimeout(() => { el.hidden = true; el.classList.remove('out'); done(); }, 380); }, ctl = Dinner.controls(el, { skip: fin }), DE = { g, W, H, gy, body, bits, c, h2, p, x: rest, ZZ, s, shake: 0, front: null, B: (a, x, y, w, h) => { g.fillStyle = a; g.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); }, mouth: (x, y) => [x + body.W - 1 - body.mx, y - body.H + body.my] };
    beep([[330, 0], [392, .1], [494, .2], [659, .3]], .1, 'triangle', .07);
    /* the card tries to get away first. A sad buddy looks away instead, and the card comes to him */
    const IN = 16, T0 = IN + (calm2 ? 6 : sad ? 38 : 50), STEP = sad ? 15 : 13, T1 = T0 + STEP * 4, hold = [Math.round(W * .24 - cw / 2), gy - body.H + body.my - ch * .5], hi = Math.round(H * .3), WAY = [hold, [W * .62 - cw / 2, hi], [W * .16 - cw / 2, hi + 26], [W * .84 - cw / 2, hi + 8], [W * .4 - cw / 2, hi - 8], hold];
    const step = () => {
      f++; const S = sad ? 14 : 48; g.setTransform(1, 0, 0, 1, 0, 0); if (DE.shake > .5) g.translate(Math.round((Math.random() - .5) * DE.shake), 0); DE.shake *= .8;
      g.fillStyle = `hsl(${hue} ${S}% 20%)`; g.fillRect(-12, 0, W + 24, H); g.fillStyle = `hsl(${hue} ${S}% 26%)`; if (!sad) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + (calm2 ? 0 : f * .012); g.beginPath(); g.moveTo(W / 2, gy - 40); g.lineTo(W / 2 + Math.cos(a) * 400, gy - 40 + Math.sin(a) * 400); g.lineTo(W / 2 + Math.cos(a + .26) * 400, gy - 40 + Math.sin(a + .26) * 400); g.fill(); }
      g.fillStyle = '#1a1033'; g.fillRect(-12, gy, W + 24, H); g.fillStyle = `hsl(${hue} ${S}% 34%)`; g.fillRect(-12, gy, W + 24, 2);
      const o = { eye: 'wide', sway: (f >> 1) % 3 - 1, step: 0, mouth: 0, duck: 0, full, z: ZZ }; let x = rest, y = gy, cx = hold[0], cy = hold[1], ca = 0; const mouthAt = d => [x + (d < 0 ? body.W - body.mx : body.mx), gy - body.H + body.my], tear = () => { const [a, b] = mouthAt(dir); bits.push({ x: a + (dir < 0 ? 7 : -7), y: b - 7, a: dir * .5, b: -.4, f: .16, c: '#8fdcff', l: 26, n: 2 }); };
      if (f < IN) { const k = Math.min(1, f / 13); cy = -ch + (hold[1] + ch) * (1 - (1 - k) ** 3); y -= sad ? 0 : f % 6 < 3 ? 3 : 0; dir = -1; }
      else if (f < T0) {
        const k = f - IN; if (sad) {
          if (k === 1) { h2.textContent = any(SAD[sad][0]); beep([[330, 0, .18], [294, .2, .18], [262, .4, .3]], .2, 'triangle', .07); } o.eye = 'sad'; o.duck = 4; dir = k > 7 && k < 27 ? 1 : -1; x += (k > 7 ? Math.min(k - 7, 8) : 0) + (k > 27 ? -Math.min(8, k - 27) : 0); o.step = k > 7 && k < 15 ? 1 + k % 2 : 0; if (k > 4 && k % 5 === 0) tear(); if (k > 12 && k < 30) cx += Math.sin((k - 12) * .7) * 5 + Math.min(9, k - 12); if (k >= 30) cx += Math.max(0, 9 - (k - 30) * 2);
        } else if (!calm2) {
          const n = T0 - IN, z = k / n * (WAY.length - 1), i = Math.min(WAY.length - 2, z | 0), m = z - i, e = m * m * (3 - 2 * m), A = WAY[i], B = WAY[i + 1]; cx = A[0] + (B[0] - A[0]) * e; cy = A[1] + (B[1] - A[1]) * e - Math.sin(m * Math.PI) * 10; ca = i < WAY.length - 2 ? (B[0] - A[0]) / W * .7 * Math.sin(m * Math.PI) + Math.sin(k * .9) * .06 : 0; const goal = i < WAY.length - 2 ? Math.max(-6, Math.min(W - body.W + 6, cx + cw / 2 - body.W / 2)) : rest, dx = goal - bx; if (i < WAY.length - 2) dir = cx + cw / 2 < bx + body.W / 2 ? -1 : 1; else dir = -1; bx += Math.max(-11, Math.min(11, dx * (i < WAY.length - 2 ? .3 : .45))); x = k > n - 3 ? rest : bx; o.step = 1 + k % 2; const leap = m > .35 && m < .95 && i > 0 && i < WAY.length - 1 ? Math.sin((m - .35) / .6 * Math.PI) : 0; y -= leap * 46; o.mouth = leap > .3 ? (k % 4 < 3 ? 1 : 0) : .3; if (k === 2) { h2.textContent = 'Come back here!'; } if (leap > .9 && k % 3 === 0) beep([[500 + i * 90, 0, .05]], .05, 'square', .03); if (k % 2) bits.push({ x: cx + cw / 2, y: cy + ch, a: 0, b: .5, c: ['#fff', col, '#ffe27a'][k % 3], l: 9, n: 2 }); if (k === n - 1) { h2.textContent = 'Got you!'; crunch(); }
        }
      } else if (f < T1) {
        const n = Math.floor((f - T0) / STEP), k = (f - T0) % STEP; dir = -1; const reach = rest + body.W - body.mx - (hold[0] + cw * (1 - n * .25)) + cw * .13, lunge = k < 4 ? k / 4 : k < 7 ? 1 : k < 11 ? 1 - (k - 7) / 4 : 0; x -= reach * lunge; o.step = lunge > 0 && lunge < 1 ? 1 : 0; o.mouth = k < 5 ? Math.min(1, k / 3) * (sad ? .6 : 1) : k < 11 ? 0 : k % 4 < 2 ? .35 : 0; o.eye = sad ? 'sad' : k < 5 ? 'cool' : 'happy'; if (sad) { o.duck = 2; if (k % 4 === 0) tear(); }
        if (k === 5 && eaten === n) { eaten++; const by = ch * [.42, .66, .3, .5][n], X = cw * (1 - n * .25); bite(X, by, cw * .3); if (n > 0) for (const m of [.12, .5, .88]) bite(cw * (1.06 - n * .25), ch * m, cw * .26); if (n === 3) q.clearRect(0, 0, cw, ch); crunch(); full += sad ? .2 : .55; for (let i = 0; i < 26; i++) bits.push({ x: hold[0] + X - cw * .2, y: hold[1] + by, a: (Math.random() - .5) * 3.6, b: -Math.random() * 2.6, f: .22, c: [`hsl(${hue} 80% 60%)`, '#fff3d6', '#ffe27a', `hsl(${hue} 70% 40%)`][i % 4], l: 40, n: 1 + i % 3 }); }
        if (k >= 5 && k < 8) cx += k % 2 ? 2 : -2;
      } else {
        const k = f - T1; if (sad) {
          /* no burp today: a small rain cloud */
          o.eye = 'sad'; o.duck = 4; o.sway = 0; if (k === 6) { h2.textContent = '*sniff*'; p.textContent = any(SAD[sad][1]); beep([[262, 0, .2], [247, .22, .2], [220, .44, .4]], .2, 'triangle', .07); } if (k % 6 === 0) tear(); const X = Math.round(x + body.W * .3), Y = Math.round(gy - body.H - 26 + Math.min(0, k * 3 - 30)); g.fillStyle = '#8d8aa3'; g.fillRect(X, Y, 44, 9); g.fillRect(X + 7, Y - 5, 28, 6); g.fillStyle = '#c4c2d6'; g.fillRect(X + 9, Y - 5, 14, 3); g.fillRect(X + 2, Y, 12, 3); if (k > 8) for (let i = 0; i < 9; i++) { g.fillStyle = '#8fdcff'; g.fillRect(X + 2 + i * 5, Y + 11 + (k * 5 + i * 13) % (body.H + 14), 1, 4); } if (k > 48) return fin();
        } else {
          DE.front = null; const Q = Dinner.after(k, DE); if (Q.end) return fin(); g.fillStyle = '#0006'; if (!Q.hide) { const pt = pal.paint(g, Q.x, Q.y, s, Q.dir, { ...Q.o, z: Q.z }), X = Math.round(Q.x), Y = Math.round(Q.y) - pt.H; DE.front?.({ head: [X + (Q.dir > 0 ? pt.hx : pt.W - 1 - pt.hx), Y + pt.hy] }); } o.gone = 1;
        }
      }
      g.fillStyle = '#0006'; g.fillRect(Math.round(x + body.W * .12), gy + 1, Math.round(body.W * .7), 2); const front = f < IN || f >= T0 || sad; if (!front) pal.paint(g, x, y, s, dir, o); 
      if (eaten < 4) { g.save(); g.translate(Math.round(cx + cw / 2), Math.round(cy + ch / 2)); if (ca) g.rotate(ca); g.drawImage(card, -Math.round(cw / 2), -Math.round(ch / 2)); g.restore(); } if (front && !o.gone) pal.paint(g, x, y, s, dir, o);
      for (let i = bits.length; i--;) { const b = bits[i]; b.x += b.a; b.y += b.b; if (b.f) b.b += b.f; if (b.y > gy - 1) { b.y = gy - 1; b.a *= .6; b.b = 0; } if (--b.l < 0) { bits.splice(i, 1); continue; } g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), b.n, b.n); }
    };
    (function loop(t) { if (!on) return; requestAnimationFrame(loop); if (t - last < 45) return; last = t; step(); if (on && ctl.hurry) { ctl.hurry--; step(); } })(performance.now());
  });
}

(() => {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); let P = [], who = null, f = 0, last = 0, tx = 0, ty = 0, x = 0, y = 0, seen = 0, boost = 0, zero = null, turn = 0, goal = 0, play = null, say = 0, D = null, R = null, moved = 0; cv.width = 90; cv.height = 126;
  const tilt = e => { if (e.gamma == null) return; if (!zero) zero = { b: e.beta, g: e.gamma }; zero.b += (e.beta - zero.b) * .01; zero.g += (e.gamma - zero.g) * .01; tx = Math.max(-1, Math.min(1, (e.gamma - zero.g) / 22)); ty = Math.max(-1, Math.min(1, (e.beta - zero.b) / 22)); seen = performance.now(); }; addEventListener('deviceorientation', tilt);
  $('strip').addEventListener('pointermove', e => { const l = e.target.closest?.('.live'); if (!l || e.pointerType === 'touch') return; const b = l.getBoundingClientRect(); tx = (e.clientX - b.left) / b.width * 2 - 1; ty = (e.clientY - b.top) / b.height * 2 - 1; seen = performance.now(); });
  const add = burst => { const a = AIR[who.type] || AIR.Colorless; return { x: 12 + Math.random() * 66, y: burst ? 63 : a.vy < 0 ? 126 : a.vy > 0 ? -2 : 8 + Math.random() * 110, p: Math.random() * 6, v: .5 + Math.random(), l: 1, c: a.c[Math.random() * a.c.length | 0], bx: burst ? (Math.random() - .5) * 5 : 0, by: burst ? (Math.random() - .6) * 5 : 0, s: 1 + (Math.random() * (a.big || 1.6) | 0) }; };
  const SONG = { Fire: [[196, 0], [294, .06], [440, .12]], Water: [[880, 0], [660, .08], [990, .16]], Lightning: [[1400, 0, .04], [300, .05, .04], [1600, .1, .05]], Grass: [[523, 0], [659, .09], [784, .18]], Psychic: [[466, 0, .2], [622, .1, .2], [932, .2, .25]], Darkness: [[147, 0, .25], [139, .14, .3]] };
  function react(l, next) {
    const m = l.closest('.pg')?.querySelector('.mate'); if (!m || !mem.get('pal', {}).show && mem.get('pal', {}).show !== undefined) { if (m) m.hidden = true; play = null; return; } m.hidden = false;
    let mood = moodOf(who); if (next && mood === who.type && who.type === pal.type() && Math.random() < .4) mood = 'same'; const [act, lines] = MOOD[mood]; m.querySelector('b').textContent = who.qty > 2 && next && Math.random() < .5 ? `${who.qty} of them? Sharing is caring.` : lines[Math.random() * lines.length | 0]; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on'); say = performance.now() + 4200; if (R && R.on && next) { const T = remarks(who), w = T[['top', 'see', 'no', 'end'][Math.random() * 4 | 0]]; m.querySelector('b').textContent = w; R.s = { stay: 2400, t0: performance.now(), lens: 0 }; play.go = actor(m.querySelector('canvas'), 'nod'); say = performance.now() + 2200; return; } R = { at: performance.now() + 2800 }; calmDown(m); play = { m, go: actor(m.querySelector('canvas'), act) };
  }
  /* ---- he climbs around the card, walks over it with a magnifying glass and says what he sees ---- */
  function remarks(c) {
    const p = price(c), any = L => L[Math.random() * L.length | 0], rk = p == null ? 0 : 1 + cards.filter(x => (price(x) || 0) > p).length, days = c.added > 1e11 ? Math.floor((Date.now() - c.added) / DAY) : -1, d = c.first > 0 && market(c) != null && c.own == null ? market(c) - c.first : 0, n = parseInt(String(c.no).replace(/\D/g, '')), set = cards.filter(x => x.set && x.set === c.set).length, big = /ultra|secret|illustration|hyper|double|mega/i.test(c.rar);
    const top = [c.photo ? `So this is ${c.name}.` : `${c.name}? I see no photo.`, c.type && c.type === pal.type() ? 'Hey, that is my cousin!' : '', c.type === 'Fire' ? 'I can feel the heat up here.' : c.type === 'Water' ? 'It is a bit wet up here.' : c.type === 'Lightning' ? 'My feet are tingling.' : c.type === 'Darkness' ? 'It is dark down there...' : ''].filter(Boolean);
    const see = [c.photo ? any(['Hmm, let me see...', 'Interesting...', 'What have we here?']) : 'No picture, no proof.', big ? 'Ooh, this one is rare!' : '', /holo/i.test(c.fin + c.rar) ? 'It shines! I like it.' : '', c.set ? `From ${c.set}.` : ''].filter(Boolean);
    const no = [n && c.no ? (n === 1 ? 'Number 1! The very first!' : c.of && n > c.of ? `Number ${n} of ${c.of}? A secret one!` : `Number ${n}${c.of ? ' of ' + c.of : ''}. Noted.`) : 'Where is the number?', set > 1 ? `You have ${set} from this set.` : '', c.qty > 1 ? `And you own ${c.qty} of these!` : '', days > 6 ? `Yours for ${days} days now.` : ''].filter(Boolean);
    const end = p == null ? ['No price. So it is priceless!'] : rk === 1 && cards.length > 2 ? [`${money(p)}! Your best card!`, 'This is the king of them all.'] : p >= 100 ? [`${money(p)}?! I need to sit down.`, 'Get it a bodyguard.'] : p >= 20 ? [`${money(p)}. Very nice.`, 'I would not eat this one.'] : p >= 1 ? [`${money(p)}. Solid.`, `That is worth ${money(p)}.`] : [`${money(p)}. Worth a hug.`, 'Cheap, but cute.', 'Can I eat this one?']; if (d > .5) end.push(`Up ${money(d)}! Good pick.`); if (d < -.5) end.push(`Down ${money(-d)}. Stay strong.`);
    return { top: any(top), see: any(see), no: any(no), end: any(end), rich: p >= 20 };
  }
  /* stops on his way: x and y are shares of the card, r is the way he stands. Eight different visits, shuffled */
  let visits = [];
  function route(c) {
    const T = remarks(c), any = L => L[Math.random() * L.length | 0], up = [{ x: 1, y: .86, r: 90, hop: 1 }, { x: 1, y: .05, r: 90 }, { x: .95, y: 0, r: 0, hop: .3 }], jump = { x: .8, y: 0, r: 0, hop: 1.2 }, bye = [{ home: 1 }, { stay: 3000, act: T.rich ? 'rich2' : 'nod', say: T.end }, { stay: 3200, act: any(['sit', 'stretch', 'sit']) }], type = MOOD[c.type] || MOOD.Colorless;
    const V = {
      inspect: () => [...up, { x: .6, y: 0, r: 0 }, { stay: 2400, act: 'peer', say: T.top }, { x: .74, y: .4, r: 0, hop: 1, lens: 1 }, { x: .5, y: .42, r: 0, lens: 1, slow: 1 }, { stay: 2700, act: 'look', say: T.see, lens: 1 }, { x: .7, y: .68, r: 0, lens: 1, slow: 1 }, { x: .5, y: .94, r: 0, lens: 1, slow: 1 }, { stay: 2700, act: 'look', say: T.no, lens: 1 }],
      nap: () => [jump, { x: .5, y: 0, r: 0 }, { stay: 1500, act: 'stretch', say: any(['Nice spot up here.', 'Perfect place for a break.']) }, { stay: 4600, act: 'nap' }, { stay: 1500, act: 'awe', say: any(['Huh? I was not sleeping!', 'I was guarding it. Lying down.']) }],
      polish: () => [{ x: .75, y: .5, r: 0, hop: 1 }, { stay: 2300, act: 'polish', say: any(['Let me clean that.', 'A bit of dust here.']) }, { x: .4, y: .5, r: 0, slow: 1, act: 'polish' }, { x: .6, y: .85, r: 0, hop: .4 }, { stay: 2300, act: 'polish', say: any(['Now it shines!', 'Good as new.']) }],
      photo: () => [{ stay: 900, act: 'nod', say: 'Say cheese!' }, { x: 1.02, y: .7, r: 0, hop: .5 }, { stay: 2700, act: 'photo', flash: 1 }, { x: .8, y: 0, r: 0, hop: 1 }, { stay: 2300, act: 'sit', say: any(['That one goes on the wall.', `${c.name} blinked. Again!`, T.top]) }],
      dance: () => [jump, { x: .55, y: 0, r: 0, hop: .4 }, { stay: 3400, act: 'dance', say: any(['This is my song!', 'Card party!']) }, { x: .25, y: 0, r: 0, hop: .5 }, { x: .75, y: 0, r: 0, hop: .7 }, { stay: 2000, act: 'nod', say: T.see }],
      patrol: () => [...up, { stay: 1500, act: 'nod', say: 'Card patrol. All good?' }, { x: .1, y: 0, r: 0, act: 'march' }, { x: .9, y: 0, r: 0, act: 'march' }, { x: .3, y: 0, r: 0, act: 'march' }, { stay: 2300, act: 'peer', say: any(['Nobody steals this one.', T.no]) }],
      hang: () => [jump, { x: .35, y: 0, r: 0 }, { x: .2, y: .28, r: 0, hop: .2 }, { stay: 2300, act: 'hang', say: any(['Whoa! Slippery!', 'Do not look down...']) }, { x: .2, y: .98, r: 0, slide: 1, act: 'hang' }, { stay: 2100, act: 'love', say: any(['Again! Again!', 'Best slide ever.']) }],
      play: () => [{ x: .5, y: .62, r: 0, hop: 1.2 }, { stay: 3600, act: type[0] === 'hide' ? 'awe' : type[0], say: any(type[1]) }, { x: .25, y: .3, r: 0, hop: .8 }, { x: .75, y: .3, r: 0, hop: .8 }, { x: .5, y: 0, r: 0, hop: .9 }, { stay: 2300, act: 'sit', say: T.top }]
    };
    if (!visits.length) visits = Object.keys(V).sort(() => Math.random() - .5); const k = visits.shift(); route.last = k; return [...V[k](), ...bye];
  }
  const lens = m => { let q = m.querySelector('.lens'); if (!q) { q = document.createElement('i'); q.className = 'lens'; q.innerHTML = '<u><img alt=""></u>'; m.append(q); } return q; };
  function roam(t) {
    if (!play || still.matches || !pal.now() || D || !R) return; const m = play.m, k = m.querySelector('canvas'), b = m.querySelector('b'), pg = m.closest('.pg');
    if (!R.on) { if (t < R.at || !who || pg?.scrollTop > 60) return; const l = pg.querySelector('.live'), q = l.getBoundingClientRect(), a = m.getBoundingClientRect(); R = { on: 1, last: t, i: -1, L: route(who), B: { x: q.left - a.left - 76, y: q.top - a.top - 106, w: l.offsetWidth, h: l.offsetHeight, left: a.left, pw: pg.clientWidth }, p: { x: 0, y: 0, r: 0, z: 1, d: 1 } }; m.classList.remove('on'); }
    const dt = Math.min(60, t - R.last), B = R.B, H = pal.shape(pal.now(), {}, 1).H, side = Math.min(.9, 25 / H), p = R.p; R.last = t; let s = R.s;
    if (!s) {
      R.i++; const e = R.L[R.i]; if (!e) { R.i = -1; R.L = route(who); return; } s = R.s = { ...e, t0: t, f: { ...p } }; if (e.home) Object.assign(s, { X: 0, Y: 0, r: 0, z: 1, hop: 1 }); else if (e.x != null) Object.assign(s, { X: B.x + e.x * B.w, Y: B.y + e.y * B.h, z: e.r ? side : e.y ? Math.min(1.25, 46 / H) : Math.min(1.15, 40 / H) });
      if (e.stay) { /* near an edge, or with the camera, he turns to the card */ const mid = B.x + B.w / 2; if (!e.lens && p.r === 0 && (e.flash || Math.abs(p.x - mid) > B.w * .3)) p.d = p.x > mid ? 1 : -1; play.go = actor(k, e.act); if (e.flash) for (const w of [1170, 2440]) setTimeout(() => { if (R?.s?.flash && play) { const l = pg.querySelector('.live'); l.classList.add('flsh'); beep([[1800, 0, .02], [900, .04, .03]], .03, 'square', .04); setTimeout(() => l.classList.remove('flsh'), 160); } }, w); if (e.say) { b.textContent = e.say; m.classList.add('on'); say = t + e.stay - 250; } } else { play.go = actor(k, e.act || (e.lens ? 'carry' : 'walk')); m.classList.remove('on'); const dx = s.X - p.x; if (s.r === 90) p.d = 1; else if (Math.abs(dx) > 4) p.d = dx < 0 ? 1 : -1; const len = Math.hypot(dx, s.Y - p.y); s.ms = s.hop ? 420 + len * .7 : len / (s.slide ? .3 : s.slow ? .07 : s.r === 90 ? .16 : .1); }
    }
    if (s.stay) { if (t - s.t0 > s.stay) R.s = null; }
    else { const u = Math.min(1, (t - s.t0) / Math.max(1, s.ms)), e = s.hop ? u * u * (3 - 2 * u) : u, up = s.hop ? Math.sin(u * Math.PI) * 54 * s.hop : 0; p.x = s.f.x + (s.X - s.f.x) * e; p.y = s.f.y + (s.Y - s.f.y) * e - up; p.r = s.f.r + (s.r - s.f.r) * Math.min(1, u * 1.6); p.z = s.f.z + (s.z - s.f.z) * e; if (u === 1) { p.y = s.Y; R.s = null; if (s.hop === 1) beep([[300, 0, .03], [220, .03, .04]], .03, 'square', .02); } }
    k.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.r.toFixed(1)}deg) scale(${(p.z * p.d).toFixed(3)},${p.z.toFixed(3)})`;
    const bw = b.offsetWidth, mid = Math.max(bw / 2 + 12, Math.min(B.pw - bw / 2 - 12, B.left + 76 + p.x)); b.style.translate = `${(mid + bw / 2 - B.left - 146).toFixed(0)}px ${(p.y + 86 - H * 2 * p.z).toFixed(0)}px`; b.style.setProperty('--tail', Math.max(8, Math.min(bw - 20, mid + bw / 2 - (B.left + 76 + p.x) - 4)).toFixed(0) + 'px');
    /* the glass shows the real photo, bigger */
    const q = lens(m), on = s?.lens && who.photo && Math.abs(goal % 360) < 1; q.classList.toggle('on', !!on);
    if (on) { /* the handle is in his mouth, the glass is out in front of him */ const O = pal.shape(pal.now(), { mouth: .3 }, 1), f = p.d * p.z * 2, hx = p.x + 76 + (O.W / 2 - O.mx) * f, hy = p.y + 106 - (O.H - O.my - 1) * 2 * p.z, gx = hx - p.d * 47, gy = hy + 24, cx = gx - 76 - B.x, cy = gy - 106 - B.y, Z = 2.1; q.style.transform = `translate(${(gx - 34).toFixed(1)}px,${(gy - 34).toFixed(1)}px)`; q.classList.toggle('flip', p.d < 0); const u = q.querySelector('img'); if (q.dataset.id !== who.id + B.w) { q.dataset.id = who.id + B.w; u.src = pic(who, 1); u.style.width = B.w * Z + 'px'; u.style.height = B.h * Z + 'px'; } u.style.transform = `translate3d(${(29 - cx * Z).toFixed(1)}px,${(29 - cy * Z).toFixed(1)}px,0)`; }
  }
  const calmDown = m => { m.querySelector('canvas').style.transform = ''; const b = m.querySelector('b'); b.style.translate = ''; b.style.removeProperty('--tail'); m.querySelector('.lens')?.classList.remove('on'); };
  /* ---- pick a card up, swing it, throw it, or drop it on the buddy ---- */
  const S = $('strip'); S.addEventListener('dragstart', e => e.preventDefault());
  S.addEventListener('pointerdown', e => { const l = e.target.closest('.live'); if (!l || D || !who || !e.isPrimary || e.button > 0) return; const b = l.getBoundingClientRect(); D = { l, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, gx: (e.clientX - b.left - b.width / 2) / b.width, gy: (e.clientY - b.top - b.height / 2) / b.height, t: performance.now(), held: 1, m: null }; moved = 0; try { l.setPointerCapture(e.pointerId); } catch {} });
  S.addEventListener('pointermove', e => {
    if (!D?.held || e.pointerId !== D.id) return; const x = e.clientX - D.x0, y = e.clientY - D.y0, t = performance.now(), dt = Math.max(4, t - D.t); if (!moved && Math.hypot(x, y) < 9) return;
    if (!moved) { moved = 1; D.l.classList.add('up'); const m = D.l.closest('.pg').querySelector('.mate'); if (m && !m.hidden && pal.now()) { const k = m.querySelector('canvas'); calmDown(m); k.near = 0; const sad = sadAbout(who); m.querySelector('b').textContent = sad ? 'Please do not...' : 'Is that for me?'; m.classList.add('on', 'front'); say = t + 2200; play = { m, go: actor(k, sad ? 'dread' : 'want') }; R = null; D.m = m; } beep([[520, 0, .04]], .04, 'triangle', .04); }
    const vx = (x - D.x) / dt, vy = (y - D.y) / dt; D.vx += (vx - D.vx) * .4; D.vy += (vy - D.vy) * .4; D.va += ((x - D.x) * -D.gy + (y - D.y) * D.gx) * .16; D.x = x; D.y = y; D.t = t;
    if (D.m) { const q = D.m.getBoundingClientRect(), d = Math.hypot(e.clientX - (q.left + 70), e.clientY - (q.top + 70)); D.m.querySelector('canvas').near = Math.max(0, Math.min(1, 1.25 - d / 220)); const o = d < 62; if (o !== D.over) { D.over = o; D.l.classList.toggle('bait', o); D.m.querySelector('b').textContent = o ? 'Let go!' : sadAbout(who) ? 'Please do not...' : 'Is that for me?'; } say = t + 1500; }
  });
  const drop = e => {
    if (!D?.held || e.pointerId !== D.id) return; D.held = 0; if (!moved) { D = null; return; } setTimeout(() => { moved = 0; }, 60); const c = who, d = D; d.l.classList.remove('up', 'bait'); d.m?.classList.remove('front'); if (performance.now() - d.t > 90) d.vx = d.vy = 0;
    if (e.type === 'pointerup' && d.over && d.m) { D = null; d.l.style.transform = ''; feed(c); return; }
    const far = Math.abs(d.x) > S.clientWidth * .3 || Math.abs(d.vx) > .55 && Math.abs(d.x) > 30, i = cur - Math.sign(d.x); if (e.type === 'pointerup' && far && Math.abs(d.x) > Math.abs(d.y) * 1.1 && vl[i] && (d.vx === 0 || Math.sign(d.vx) === Math.sign(d.x))) { S.scrollTo({ left: i * S.clientWidth, behavior: 'smooth' }); beep([[700, 0, .04], [900, .04, .04]], .04, 'triangle', .04); }
    if (d.m && who === c) setTimeout(() => { if (who === c && !D?.held) react(d.l); }, 650);
  };
  S.addEventListener('pointerup', drop); S.addEventListener('pointercancel', drop);
  function swing() {
    if (!D) return; const d = D; d.va += -d.a * .09; d.va *= .86; d.a = Math.max(-38, Math.min(38, d.a + d.va)); if (!d.held) { d.vx += -d.x * .0011; d.vy += -d.y * .0011; d.vx *= .87; d.vy *= .87; d.x += d.vx * 16; d.y += d.vy * 16; if (Math.hypot(d.x, d.y) < .6 && Math.abs(d.a) < .3 && Math.hypot(d.vx, d.vy) < .02) { d.l.style.transform = ''; D = null; return; } }
    if (moved || !d.held) d.l.style.transform = `translate(${d.x.toFixed(1)}px,${d.y.toFixed(1)}px) rotate(${d.a.toFixed(2)}deg)${d.held ? ' scale(' + (d.over ? .62 : 1.05) + ')' : ''}`;
    if (d.held && moved) { tx = Math.max(-1, Math.min(1, d.vx * .9)); ty = Math.max(-1, Math.min(1, d.vy * .9)); seen = performance.now(); d.vx *= .93; d.vy *= .93; }
  }
  $('strip').addEventListener('click', e => {
    if (!who || moved) return; const m = e.target.closest('.mate'); if (m) { react(m, true); beep([[880, 0, .06], [1175, .07, .08]], .1, 'triangle', .07); return; }
    const l = e.target.closest('.live'); if (!l) return; scene.motion?.(); try { if (self.DeviceOrientationEvent?.requestPermission) DeviceOrientationEvent.requestPermission().catch(() => {}); } catch {}
    /* a tap turns the card over, with a jump and a burst of its element */
    zero = null; goal += 180; if (still.matches) turn = goal; else { for (let i = 0; i < 46; i++) P.push(add(true)); boost = 30; } beep(SONG[who.type] || [[392, 0], [587, .08], [784, .16]], .13, who.type === 'Lightning' ? 'square' : 'triangle', .07); navigator.vibrate?.(25);
  });
  (function loop(t) {
    requestAnimationFrame(loop); if ($('view').hidden) { who = null; play = null; D = null; R = null; return; } if (!$('crop').hidden) return; const c = vl[cur], pg = $('strip').children[cur], l = pg?.querySelector('.live'); if (!c || !l) return;
    swing(); if (R?.on && play && !play.m.isConnected) R = null; roam(t); if (who !== c) { if (D && !D.held) { D.l.style.transform = ''; D = null; } if (play) calmDown(play.m); R = null; const first = !who; who = c; P = []; goal = 0; turn = still.matches ? 0 : first ? -200 : 0; if (c.cid && c.type === undefined) once('/cards/' + encodeURIComponent(c.cid)).then(d => { c.type = d.types?.[0] || d.category || ''; put(c); }).catch(() => {}); setTimeout(() => { if (who === c && l.isConnected) react(l); }, first ? 750 : 380); }
    if (cv.parentNode !== l) l.append(cv); if (play && !play.m.isConnected) react(l); if (say && t > say) { say = 0; for (const m of $('strip').querySelectorAll('.mate.on')) m.classList.remove('on'); }
    turn += (goal - turn) * .13; if (Math.abs(goal - turn) < .3) turn = goal; const spin = Math.abs(goal - turn), W = $('strip').clientWidth, sl = $('strip').scrollLeft;
    /* swiping turns the cards like pages */
    if (!still.matches) for (const k of [cur - 1, cur, cur + 1]) { const e = $('strip').children[k]?.querySelector('.live'); if (!e) continue; const o = Math.max(-1, Math.min(1, (k * W - sl) / W)); e.style.setProperty('--sw', (o * -72).toFixed(1) + 'deg'); e.style.setProperty('--fl', k === cur ? turn.toFixed(1) + 'deg' : '0deg'); e.style.setProperty('--z', ((1 - Math.abs(o) * .16) * (1 + (k === cur ? Math.sin(Math.min(1, spin / 180) * Math.PI) * .12 : 0))).toFixed(3)); }
    else l.style.setProperty('--fl', turn + 'deg');
    if (still.matches) { l.style.setProperty('--fo', .1); if (play && t - last > 400) { last = t; play.go(); } return; }
    if (t - seen > 1500) { tx = Math.sin(t / 1300) * .55; ty = Math.cos(t / 1700) * .4; } x += (tx - x) * .12; y += (ty - y) * .12;
    const s = l.style, holo = /holo|ultra|secret|illustration|double|hyper/i.test(c.rar + ' ' + c.fin); s.setProperty('--ry', (x * 15).toFixed(2) + 'deg'); s.setProperty('--rx', (-y * 12).toFixed(2) + 'deg'); s.setProperty('--m', (50 + x * 45).toFixed(1) + '%'); s.setProperty('--fx', (50 + x * 60).toFixed(1) + '%'); s.setProperty('--fy', (50 + y * 60).toFixed(1) + '%'); s.setProperty('--gx', (50 + x * 45).toFixed(1) + '%'); s.setProperty('--gy', (35 + y * 45).toFixed(1) + '%'); s.setProperty('--fo', holo ? .26 : .09);
    if (t - last < 45) return; last = t; f++; if (f % 2 && play) play.go(); if (boost) boost--; const a = AIR[c.type] || AIR.Colorless; if (P.length < a.n + boost && f % 2) P.push(add()); g.clearRect(0, 0, 90, 126);
    P = P.filter(p => (p.l -= a.vy ? .008 : .05) > 0 && p.y > -4 && p.y < 130);
    for (const p of P) { p.x += Math.sin(f * .12 + p.p) * a.sway * .5 + p.bx; p.y += a.vy * p.v + p.by; p.bx *= .88; p.by *= .88; g.globalAlpha = p.l < .3 ? .5 : 1; g.fillStyle = p.c; const X = Math.round(p.x), Y = Math.round(p.y);
      if (a.bolt) { let q = X, r = Y; for (let i = 0; i < 5; i++) { g.fillRect(q, r, 1, 3); r += 3; q += (i + (p.p * 9 | 0)) % 2 ? 2 : -2; } } else if (a.star) { g.fillRect(X - 1, Y, 3, 1); g.fillRect(X, Y - 1, 1, 3); if (p.l > .5) { g.fillRect(X - 2, Y, 5, 1); g.fillRect(X, Y - 2, 1, 5); } } else if (a.ring && p.s > 1) { g.fillRect(X, Y - 1, 2, 1); g.fillRect(X, Y + 2, 2, 1); g.fillRect(X - 1, Y, 1, 2); g.fillRect(X + 2, Y, 1, 2); } else if (a.leaf) { g.fillRect(X, Y, 2, 1); g.fillRect(X + 1, Y + 1, 2, 1); } else g.fillRect(X, Y, p.s, p.s); }
    g.globalAlpha = 1;
  })(0);
})();

/* ---------- the present, once, on the very first start ---------- */
function firstTime() { if (!$('inst').hidden || mem.get('opened', 0)) return; if (cards.length) { mem.set('opened', 1); return; } unwrap(); }
function unwrap() {
  const el = $('gift'), cv = el.querySelector('canvas'), g = cv.getContext('2d'), Z = 5; el.hidden = false; el.classList.remove('out'); document.body.style.overflow = 'hidden';
  const W = cv.width = Math.ceil(innerWidth / Z), H = cv.height = Math.ceil(el.clientHeight / Z), h2 = el.querySelector('h2'), p = el.querySelector('p'), cx = W >> 1, fl = Math.round(H * .8), B = 42, D = 34; h2.textContent = 'A present for Vinny'; p.textContent = 'Tap to unwrap';
  let taps = 0, f = 0, last = 0, on = true, kick = 0, bits = [], open = 0; const snow = Array.from({ length: 60 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: .3 + Math.random() * .7 }));
  const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const tear = n => { for (let i = 0; i < n; i++) bits.push({ x: cx - B / 2 + Math.random() * B, y: fl - Math.random() * D, a: (Math.random() - .5) * 3.4, b: -1 - Math.random() * 2.4, c: ['#e23d5b', '#ff8197', '#fff3d6', '#ffe27a'][i % 4], w: 2 + (i % 3), h: 1 + (i % 2) }); };
  el.onclick = () => {
    if (open) { if (f - open > 34) end(); return; } taps++; kick = 6; tear(14 + taps * 5); beep([[180 + taps * 70, 0, .05], [120 + taps * 50, .05, .07]], .07, 'sawtooth', .05); navigator.vibrate?.(20); p.textContent = ['Keep going', 'More', 'Almost', ''][Math.min(3, taps - 1)];
    if (taps === 4) { open = f + 1; tear(90); beep([[392, 0], [494, .1], [587, .2], [784, .3], [988, .4], [1175, .5, .5]], .13, 'square', .05); h2.textContent = 'Your own card collection!'; p.textContent = 'Tap to start'; }
  };
  const end = () => { if (!on) return; on = false; mem.set('opened', 1); el.onclick = null; el.classList.add('out'); document.body.style.overflow = ''; setTimeout(() => { el.hidden = true; el.classList.remove('out'); scene.hop(); }, 400); };
  (function loop(t) {
    if (!on) return; requestAnimationFrame(loop); if (t - last < 60) return; last = t; f++; if (kick) kick--;
    const S = ['#27174f', '#33205f', '#472a72', '#5d3580']; S.forEach((c, i) => { const y = Math.round(i * fl / 4), h = Math.ceil(fl / 4) + 1; R(c, 0, y, W, h); if (i) for (let x = i % 2; x < W; x += 2) R(S[i - 1], x, y, 1, 1); });
    const o = open ? f - open : 0, lift = open ? Math.min(60, o * 4) : 0; if (open) { g.fillStyle = '#7a4a9a'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + f * .02; g.beginPath(); g.moveTo(cx, fl - D); g.lineTo(cx + Math.cos(a) * 260, fl - D + Math.sin(a) * 260); g.lineTo(cx + Math.cos(a + .24) * 260, fl - D + Math.sin(a + .24) * 260); g.fill(); } }
    for (let x = 0; x < W; x++) R('#fff', x, fl + Math.round(Math.sin(x * .12)), 1, H); for (let x = 0; x < W; x += 5) R('#c6d9fb', x, fl + 7 + (x * 7) % 9, 3, 1);
    const sx = still.matches ? 0 : kick ? (kick % 2 ? 2 : -2) : f % 46 < 6 && !open ? (f % 2 ? 1 : -1) : 0, x0 = cx - B / 2 + sx, y0 = fl - D + 3;
    if (open) { /* mini Vinny jumps out with a card */ const up = Math.min(1, o / 10), hop = o > 12 && !still.matches ? Math.abs(Math.sin(o * .25)) * 5 : 0; g.save(); const b = canvas(17, 30), q = b.getContext('2d'); drawVin(q, 1, 29, 1, { hat: true, blink: f % 34 < 2, happy: true }); g.imageSmoothingEnabled = false; g.drawImage(b, Math.round(cx - 17), Math.round(y0 + 4 - up * 60 - hop), 34, 60); g.restore(); }
    /* the box: brown under the paper, which goes away tap by tap */
    R('#1a1033', x0 - 1, y0 - 1, B + 2, D + 2); R('#c8693a', x0, y0, B, D); R('#a4502c', x0 + B - 8, y0, 8, D); R('#f0a05a', x0, y0, B, 2);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) if (!open && ((i * 7 + j * 11) % 5) >= taps) { R('#e23d5b', x0 + i * 7, y0 + j * 7, 7, Math.min(7, D - j * 7)); R('#ff8197', x0 + i * 7 + 2, y0 + j * 7 + 2, 2, 2); R('#b52a48', x0 + i * 7 + (i === 5 ? 3 : 7), y0 + j * 7, i === 5 ? 4 : 0, Math.min(7, D - j * 7)); }
    if (!open) { R('#ffe27a', x0 + 18, y0, 6, D); R('#ffbd3d', x0 + 22, y0, 2, D); }
    const ly = y0 - 8 - lift, lx = x0 - 3 + (open ? o * 1.5 : 0); if (lift < 60) { R('#1a1033', lx - 1, ly - 1, B + 8, 10); R(taps > 2 ? '#c8693a' : '#f0506e', lx, ly, B + 6, 8); R('#ffe27a', lx + 21, ly, 6, 8); if (taps < 3) { for (const [a, b, w, h] of [[10, -8, 9, 7], [28, -8, 9, 7]]) { R('#1a1033', lx + a - 1, ly + b - 1, w + 2, h + 2); R('#ffe27a', lx + a, ly + b, w, h); R('#d9902a', lx + a + 3, ly + b + 2, 3, 3); } R('#ffbd3d', lx + 20, ly - 6, 8, 6); } }
    bits = bits.filter(b => b.y < H); for (const b of bits) { b.x += b.a; b.y += b.b; b.b += .13; R(b.c, b.x, b.y, b.w, b.h); }
    for (const s of snow) { s.y += s.v; if (s.y > H) { s.y = -1; s.x = Math.random() * W; } R('#fff', s.x, s.y, 1, 1); }
  })(performance.now());
}
