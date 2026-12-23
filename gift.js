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
  save: () => ({ hist: mem.get('hist', []), pal: mem.get('pal', null), title: savedTitle() }),
  load(m) {
    if (!m || typeof m !== 'object') return;
    if (Array.isArray(m.hist)) { const M = new Map([...m.hist, ...mem.get('hist', [])].filter(p => p && /^\d{4}-\d\d-\d\d$/.test(p.d) && Number.isFinite(p.v)).map(p => [p.d, { d: p.d, v: p.v, n: +p.n || 0 }])); mem.set('hist', [...M.values()].sort((a, b) => a.d < b.d ? -1 : 1)); }
    if (m.pal?.name && !mem.get('pal', {}).name) mem.set('pal', { ...mem.get('pal', {}), name: String(m.pal.name).slice(0, 16) });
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
function openValue(days = 30) {
  if (!cards.length) return; relink = null; shot = null;
  const all = mem.get('hist', []), from = days ? new Date(Date.now() - days * 864e5) : 0, key = from && `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}`, H = all.filter(p => !key || p.d >= key), a = H[0], z = H[H.length - 1], df = z && a ? z.v - a.v : 0;
  const day = p => new Date(p.d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const mv = cards.filter(c => c.first > 0 && c.own == null && market(c) != null).map(c => ({ c, d: market(c) - c.first })).filter(x => Math.abs(x.d) >= .01).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, 4), sg = d => (d >= 0 ? '+' : '-') + money(Math.abs(d));
  $('slip').innerHTML = `<h2>${money(z ? z.v : 0)}</h2><p>${H.length > 1 ? `<span class="${df >= 0 ? 'up' : 'down'}">${sg(df)}</span> since ${day(a)}, including cards you added` : 'Your line starts today. Come back tomorrow to see it move.'}</p><div class="seg">${[[7, 'Week'], [30, 'Month'], [365, 'Year'], [0, 'All']].map(([d, t]) => `<button data-d="${d}" aria-pressed="${d === days}">${t}</button>`).join('')}</div><canvas class="chart" role="img" aria-label="Collection value over time"></canvas>${mv.length ? '<h2 style="font-size:28px;margin:18px 0 4px">Price changes since you added them</h2>' + mv.map(x => `<div class="hit" style="min-height:48px"><span class="nm"><b>${esc(x.c.name)}</b></span><span class="p ${x.d >= 0 ? 'up' : 'down'}">${sg(x.d)}</span></div>`).join('') : ''}<div class="stack"><button class="btn wh" id="vc">Close</button></div>`;
  $('sheet').hidden = false; $('vc').onclick = closeSlip; for (const b of $('slip').querySelectorAll('.seg button')) b.onclick = () => openValue(+b.dataset.d); if (H.length) drawChart($('slip').querySelector('.chart'), H);
}
$('hud').onclick = () => openValue(); $('hud').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openValue(); } };

/* ---------- the buddy: hatches at 3 cards, grows at 10, 30 and 100 ---------- */
const TINT = { Fire: ['#f2683c', '#ffb36b', '#a93426'], Water: ['#3f8fe0', '#9bd6ff', '#25539c'], Grass: ['#4fa85a', '#b5e07f', '#2b6a42'], Lightning: ['#efbb2e', '#fff0a0', '#a87413'], Psychic: ['#b05fd0', '#f0b6f2', '#6d3490'], Fighting: ['#c0703f', '#f0bd8a', '#7a3f22'], Darkness: ['#4a4f78', '#949bcc', '#282b4a'], Metal: ['#8494a6', '#d5e0ea', '#4d5a69'], Dragon: ['#b79a32', '#f0e08c', '#6e5a17'], Fairy: ['#ea77a8', '#ffc7de', '#a13f6d'], Colorless: ['#b9a894', '#f2e7d6', '#756552'] };
const PAL = [
  ['....kkkk....', '...kllbbk...', '..klbbgbbk..', '.klbbbbbbdk.', '.kbbgbbbbdk.', 'kbbbbbbgbbdk', 'kbgbbbbbbbdk', 'kbbbbbgbbddk', '.kbbbbbbbdk.', '..kddddddk..', '...kkkkkk...'],
  ['.....mm.....', '....mmkmm...', '..kkkkkkkk..', '.klbbbbbbbk.', 'klbbbwwbwwbk', 'kbbbbwkbwkbk', 'kbbbbbbbbbbk', 'kdbbllllllbk', '.kddlllllbk.', '..kkkkkkkk..', '..kk...kk...'],
  ['.......mm.m.....', '.....mmmkmm.....', '.....kkkkkkk....', '....klbbbbbbk...', '...klbbbwwbwwk..', '...kbbbbwkbwkk..', 'gg.kbbbbbbbbbk..', 'ggkkdbbbkkkkbk..', '.kbkddbllllbk...', '..kbbdblllllbk..', '...kkdbllllllk..', '....kddblllbk...', '....kkkkkkkkk...', '....kkk...kkk...'],
  ['.......m..mm........', '.....mmmmmkmmm......', '....mmkkkkkkkmm.....', '.....klbbbbbbbk.....', '....klbbbbwwbwwk....', '....kbbbbbwkbwkk....', '....kbbbbbbbbbbbk...', 'ggg.kdbbbbbwbwbbk...', 'gwgkkddbbkkkkkkk....', 'gggkbkddbllllllbk...', '.kkkbbkdbllkkkllbk..', '..kkbbbddblllllllk..', '....kkkddbllkkkllk..', '.....kkddblllllllk..', '.....kkdddblllllk...', '......kkkkkkkkkkk...', '......kkkk..kkkk....']
];
const pal = (() => {
  const STEP = [0, 3, 10, 30, 100], TITLE = ['Egg', 'Hatchling', 'Youngster', 'Full grown', 'Legend'];
  const total = () => cards.reduce((a, c) => a + c.qty, 0), stage = n => STEP.filter(x => n >= x).length - 1, look = s => PAL[Math.min(3, s)];
  const type = () => { const m = {}; for (const c of cards) if (TINT[c.type]) m[c.type] = (m[c.type] || 0) + c.qty; return Object.keys(m).sort((a, b) => m[b] - m[a])[0] || 'Water'; };
  let x = 2, hop = 0, heart = 0, live = false, box = null;
  function paint(g, X, Y, s, dir, { t = type(), blink = false, step = 0, dark = false } = {}) {
    const R = look(s), [b, l, d] = TINT[t] || TINT.Water, C = { k: '#1a1033', b, l, d, w: '#fff', m: '#5cc48a', g: s === 4 ? '#fff' : s ? '#ffe27a' : l }; X = Math.round(X); Y = Math.round(Y) - R.length;
    R.forEach((r, j) => { for (let i = 0; i < r.length; i++) { let c = r[i]; if (c === '.') continue; if (blink && c === 'w') c = 'k'; if (s && j === R.length - 1 && step) { if (i < r.length / 2) continue; } g.fillStyle = dark ? '#fff' : C[c]; g.fillRect(X + (dir > 0 ? i : r.length - 1 - i), Y + j, 1, 1); } });
  }
  function draw(g, o) {
    if (!live || !cards.length) { box = null; return; } const s = stage(total()), R = look(s), w = R[0].length; let y = o.floor + 1;
    if (!s) { x = 6; const wob = o.f % 40 < 8 ? (o.f % 2 ? 1 : -1) : 0; paint(g, x + wob, y, 0, 1); }
    else { const goal = Math.max(1, Math.min(o.W - 44 - w, o.bx + (o.dir > 0 ? -w - 4 : 16))), dx = goal - x, go = Math.abs(dx) > 1.5; if (go) x += Math.max(-1.5, Math.min(1.5, dx)); if (hop) hop--; y -= hop ? Math.round(Math.sin(hop / 7 * Math.PI) * 8) : go && o.step % 2 ? 1 : 0; paint(g, x, y, s, go ? Math.sign(dx) : o.dir, { blink: (o.f + 17) % 41 < 2, step: go && o.step % 2 }); if (s === 4 && o.f % 3 === 0) { g.fillStyle = '#fff3a8'; g.fillRect(Math.round(x + (o.f * 7) % w), Math.round(y - R.length + (o.f * 5) % R.length), 1, 1); } }
    if (heart) { heart--; const hx = Math.round(x + w / 2 - 2), hy = Math.round(y - R.length - 8 + heart * .4); g.fillStyle = '#ff5d6c'; for (const [a, b, c] of [[0, 0, 2], [3, 0, 2], [0, 1, 5], [1, 2, 3], [2, 3, 1]]) g.fillRect(hx + a, hy + b, c, 1); }
    box = { x, y: y - R.length, w, h: R.length };
  }
  function hit(px, py) { if (!box || px < box.x - 3 || px > box.x + box.w + 3 || py < box.y - 4 || py > box.y + box.h + 3) return false; hop = 7; heart = 14; beep(stage(total()) ? [[880, 0, .06], [1175, .07, .1]] : [[240, 0, .05], [300, .08, .05]], .1, 'triangle', .07); setTimeout(open, 450); return true; }
  const name = () => mem.get('pal', {}).name || 'Your buddy';
  function open() {
    if (!$('sheet').hidden) return; relink = null; shot = null; const n = total(), s = stage(n), next = STEP[s + 1], left = next - n;
    $('slip').innerHTML = `<div class="palbox"><canvas width="36" height="26"></canvas></div><h2>${s ? esc(name()) : 'A mystery egg'}</h2><p>${s ? TITLE[s] + ', ' + type() + ' type. ' : 'Something is moving in there. '}${next ? `${left} more ${left === 1 ? 'card' : 'cards'} until it ${s ? 'grows' : 'hatches'}.` : 'It cannot get any bigger. Well done.'} ${s ? 'Its color follows the type you collect most.' : ''}</p>${s ? '<form class="sf" id="pf"><input id="pn" maxlength="16" placeholder="Give it a name" aria-label="Name of your buddy" autocomplete="off" autocapitalize="words"><button class="btn or">Save</button></form>' : ''}<div class="stack">${s ? '<button class="btn" id="pp">Pet it</button>' : ''}<button class="btn wh" id="pc">Close</button></div>`;
    $('sheet').hidden = false; const cv = $('slip').querySelector('canvas'), g = cv.getContext('2d'); let f = 0, jump = 0, love = 0;
    const iv = setInterval(() => { if (!cv.isConnected || $('sheet').hidden) { clearInterval(iv); return; } f++; if (jump) jump--; if (love) love--; g.clearRect(0, 0, 36, 26); const w = look(s)[0].length, y = 24 - (jump ? Math.round(Math.sin(jump / 7 * Math.PI) * 4) : 0); g.fillStyle = '#3b2f66'; g.fillRect(6, 24, 24, 1); paint(g, (36 - w) / 2 + (!s && f % 20 < 6 ? f % 2 : 0), y, s, 1, { blink: f % 30 < 2 }); if (love) { g.fillStyle = '#ff5d6c'; for (const [a, b, c] of [[0, 0, 2], [3, 0, 2], [0, 1, 5], [1, 2, 3], [2, 3, 1]]) { g.fillRect(3 + a, 3 + love / 3 + b, c, 1); g.fillRect(28 + a, 5 + love / 3 + b, c, 1); } } }, 110);
    $('pc').onclick = closeSlip; if (!s) return; $('pn').value = mem.get('pal', {}).name || '';
    $('pp').onclick = () => { jump = 7; love = 12; beep([[880, 0, .06], [1175, .07, .06], [1568, .14, .1]], .1, 'triangle', .07); };
    $('pf').onsubmit = e => { e.preventDefault(); mem.set('pal', { ...mem.get('pal', {}), name: $('pn').value.replace(/\s+/g, ' ').trim() }); closeSlip(); beep([[659, 0], [880, .08]]); };
  }
  /* a short scene when it hatches or grows */
  function grown() {
    const s = stage(total()), was = mem.get('pal', {}).stage ?? 0; if (s === was) return; mem.set('pal', { ...mem.get('pal', {}), stage: s }); if (s < was) return;
    return new Promise(done => {
      const el = $('gift'), cv = el.querySelector('canvas'), g = cv.getContext('2d'), Z = 6; el.hidden = false; el.classList.remove('out'); const W = cv.width = Math.ceil(innerWidth / Z), H = cv.height = Math.ceil(el.clientHeight / Z), h2 = el.querySelector('h2'), p = el.querySelector('p'); h2.textContent = was ? 'What is happening?' : 'The egg is moving!'; p.textContent = '';
      let f = 0, last = 0, on = true, bits = []; const FLIP = still.matches ? 1 : 34, fin = () => { if (!on || f < FLIP + 8) return; on = false; el.onclick = null; el.classList.add('out'); setTimeout(() => { el.hidden = true; el.classList.remove('out'); done(); }, 380); }; el.onclick = fin; beep([[220, 0], [262, .4], [330, .8], [392, 1.2], [494, 1.6], [587, 1.9]], .16, 'triangle', .07);
      (function loop(t) { if (!on) return; requestAnimationFrame(loop); if (t - last < 70) return; last = t; f++; const cy = Math.round(H * .62), fl = f === FLIP;
        g.fillStyle = '#27174f'; g.fillRect(0, 0, W, H); g.fillStyle = f > FLIP ? '#4a2f80' : '#33215f'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + f * .03; g.beginPath(); g.moveTo(W / 2, cy - 8); g.lineTo(W / 2 + Math.cos(a) * 200, cy + Math.sin(a) * 200); g.lineTo(W / 2 + Math.cos(a + .26) * 200, cy + Math.sin(a + .26) * 200); g.fill(); }
        if (fl) { for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283, v = .6 + Math.random() * 2.2; bits.push({ x: W / 2, y: cy - 8, a: Math.cos(a) * v, b: Math.sin(a) * v - .8, c: ['#ffe27a', '#fff', ...TINT[type()]][i % 5] }); } h2.textContent = was ? `${name()} grew!` : 'It hatched!'; p.textContent = TITLE[s]; beep(WIN); navigator.vibrate?.([40, 60, 40]); }
        const cur2 = f < FLIP ? was : s, w = look(cur2)[0].length, sh = f < FLIP ? Math.round(Math.sin(f * 1.7) * (f / FLIP) * 2) : 0, y = cy - (f > FLIP && f % 14 < 5 ? 3 : 0); g.fillStyle = '#1a1033'; g.fillRect(Math.round(W / 2 - w / 2), cy, w, 1);
        paint(g, W / 2 - w / 2 + sh, y, cur2, 1, { dark: Math.abs(f - FLIP) < 4, blink: f % 26 < 2 }); bits = bits.filter(b => b.y < H); for (const b of bits) { b.x += b.a; b.y += b.b; b.b += .09; g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), 1, 1); } if (f > FLIP + 42) fin(); })(performance.now());
    });
  }
  return { draw, hit, grown, open, start() { live = true; if (mem.get('pal', {}).stage == null) mem.set('pal', { ...mem.get('pal', {}), stage: stage(total()) }); }, paint, stage };
})();

/* ---------- living cards: tilt, foil, and air that fits the type ---------- */
const AIR = { Fire: { c: ['#ffe27a', '#ff9a3d', '#f2502c'], vy: -1.1, sway: .5, n: 26, big: 2 }, Water: { c: ['#bfeaff', '#6cc4ff', '#fff'], vy: -.6, sway: .6, n: 20, ring: 1 }, Grass: { c: ['#8fd45a', '#4fa85a', '#d6f07f'], vy: .55, sway: 1.1, n: 18, leaf: 1 }, Lightning: { c: ['#fff6b0', '#ffe03d'], vy: 0, sway: 0, n: 5, bolt: 1 }, Psychic: { c: ['#f0b6f2', '#b05fd0', '#fff'], vy: -.3, sway: 1.3, n: 20 }, Fighting: { c: ['#f0bd8a', '#c0703f'], vy: -.25, sway: .3, n: 22 }, Darkness: { c: ['#0f1024', '#4a4f78', '#7f5fb0'], vy: -.5, sway: .9, n: 26, big: 3 }, Metal: { c: ['#fff', '#d5e0ea'], vy: 0, sway: 0, n: 9, star: 1 }, Dragon: { c: ['#f0e08c', '#5dc8ff', '#ff9a3d'], vy: -.7, sway: 1.2, n: 24 }, Fairy: { c: ['#ffc7de', '#ff8fbd', '#fff'], vy: -.3, sway: .8, n: 12, star: 1 }, Colorless: { c: ['#fff', '#f2e7d6'], vy: .35, sway: .9, n: 16 } };
(() => {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); let P = [], who = null, f = 0, last = 0, tx = 0, ty = 0, x = 0, y = 0, seen = 0, boost = 0, zero = null; cv.width = 90; cv.height = 126;
  const tilt = e => { if (e.gamma == null) return; if (!zero) zero = { b: e.beta, g: e.gamma }; zero.b += (e.beta - zero.b) * .01; zero.g += (e.gamma - zero.g) * .01; tx = Math.max(-1, Math.min(1, (e.gamma - zero.g) / 22)); ty = Math.max(-1, Math.min(1, (e.beta - zero.b) / 22)); seen = performance.now(); }; addEventListener('deviceorientation', tilt);
  $('strip').addEventListener('pointermove', e => { const l = e.target.closest?.('.live'); if (!l) return; const b = l.getBoundingClientRect(); tx = (e.clientX - b.left) / b.width * 2 - 1; ty = (e.clientY - b.top) / b.height * 2 - 1; seen = performance.now(); });
  const add = burst => { const a = AIR[who.type] || AIR.Colorless; return { x: 12 + Math.random() * 66, y: burst ? 63 : a.vy < 0 ? 126 : a.vy > 0 ? -2 : 8 + Math.random() * 110, p: Math.random() * 6, v: .5 + Math.random(), l: 1, c: a.c[Math.random() * a.c.length | 0], bx: burst ? (Math.random() - .5) * 5 : 0, by: burst ? (Math.random() - .6) * 5 : 0, s: 1 + (Math.random() * (a.big || 1.6) | 0) }; };
  const SONG = { Fire: [[196, 0], [294, .06], [440, .12]], Water: [[880, 0], [660, .08], [990, .16]], Lightning: [[1400, 0, .04], [300, .05, .04], [1600, .1, .05]], Grass: [[523, 0], [659, .09], [784, .18]], Psychic: [[466, 0, .2], [622, .1, .2], [932, .2, .25]], Darkness: [[147, 0, .25], [139, .14, .3]] };
  $('strip').addEventListener('click', e => { const l = e.target.closest('.live'); if (!l || !who) return; scene.motion?.(); try { if (self.DeviceOrientationEvent?.requestPermission) DeviceOrientationEvent.requestPermission().catch(() => {}); } catch {} zero = null; if (!still.matches) { l.classList.remove('wake'); void l.offsetWidth; l.classList.add('wake'); setTimeout(() => l.classList.remove('wake'), 950); for (let i = 0; i < 46; i++) P.push(add(true)); boost = 30; } beep(SONG[who.type] || [[392, 0], [587, .08], [784, .16]], .13, who.type === 'Lightning' ? 'square' : 'triangle', .07); navigator.vibrate?.(25); });
  (function loop(t) {
    requestAnimationFrame(loop); if ($('view').hidden) { who = null; return; } const c = vl[cur], l = $('strip').children[cur]?.querySelector('.live'); if (!c || !l) return;
    if (who !== c) { who = c; P = []; if (c.cid && c.type === undefined) once('/cards/' + encodeURIComponent(c.cid)).then(d => { c.type = d.types?.[0] || d.category || ''; put(c); }).catch(() => {}); } if (cv.parentNode !== l) l.append(cv);
    if (still.matches) { l.style.setProperty('--fo', .12); return; }
    if (t - seen > 1500) { tx = Math.sin(t / 1300) * .55; ty = Math.cos(t / 1700) * .4; } x += (tx - x) * .12; y += (ty - y) * .12;
    const s = l.style, holo = /holo|rare|ultra|secret|illustration|double|hyper|promo/i.test(c.rar + ' ' + c.fin + ' ' + c.set); s.setProperty('--ry', (x * 15).toFixed(2) + 'deg'); s.setProperty('--rx', (-y * 12).toFixed(2) + 'deg'); s.setProperty('--m', (50 + x * 45).toFixed(1) + '%'); s.setProperty('--fx', (50 + x * 60).toFixed(1) + '%'); s.setProperty('--fy', (50 + y * 60).toFixed(1) + '%'); s.setProperty('--gx', (50 + x * 45).toFixed(1) + '%'); s.setProperty('--gy', (35 + y * 45).toFixed(1) + '%'); s.setProperty('--fo', holo ? .42 : .16);
    if (t - last < 45) return; last = t; f++; if (boost) boost--; const a = AIR[c.type] || AIR.Colorless; if (P.length < a.n + boost && f % 2) P.push(add()); g.clearRect(0, 0, 90, 126);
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
    if (open) { /* robot jumps out with a card */ const up = Math.min(1, o / 10), hop = o > 12 && !still.matches ? Math.abs(Math.sin(o * .25)) * 5 : 0; g.save(); const b = canvas(14, 22), q = b.getContext('2d'); drawBot(q, 1, 21, 1, { hat: true, blink: f % 34 < 2 }); g.imageSmoothingEnabled = false; g.drawImage(b, Math.round(cx - 14), Math.round(y0 + 20 - up * 60 - hop), 28, 44); g.restore(); }
    /* the box: brown under the paper, which goes away tap by tap */
    R('#1a1033', x0 - 1, y0 - 1, B + 2, D + 2); R('#c8693a', x0, y0, B, D); R('#a4502c', x0 + B - 8, y0, 8, D); R('#f0a05a', x0, y0, B, 2);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) if (!open && ((i * 7 + j * 11) % 5) >= taps) { R('#e23d5b', x0 + i * 7, y0 + j * 7, 7, Math.min(7, D - j * 7)); R('#ff8197', x0 + i * 7 + 2, y0 + j * 7 + 2, 2, 2); R('#b52a48', x0 + i * 7 + (i === 5 ? 3 : 7), y0 + j * 7, i === 5 ? 4 : 0, Math.min(7, D - j * 7)); }
    if (!open) { R('#ffe27a', x0 + 18, y0, 6, D); R('#ffbd3d', x0 + 22, y0, 2, D); }
    const ly = y0 - 8 - lift, lx = x0 - 3 + (open ? o * 1.5 : 0); if (lift < 60) { R('#1a1033', lx - 1, ly - 1, B + 8, 10); R(taps > 2 ? '#c8693a' : '#f0506e', lx, ly, B + 6, 8); R('#ffe27a', lx + 21, ly, 6, 8); if (taps < 3) { for (const [a, b, w, h] of [[10, -8, 9, 7], [28, -8, 9, 7]]) { R('#1a1033', lx + a - 1, ly + b - 1, w + 2, h + 2); R('#ffe27a', lx + a, ly + b, w, h); R('#d9902a', lx + a + 3, ly + b + 2, 3, 3); } R('#ffbd3d', lx + 20, ly - 6, 8, 6); } }
    bits = bits.filter(b => b.y < H); for (const b of bits) { b.x += b.a; b.y += b.b; b.b += .13; R(b.c, b.x, b.y, b.w, b.h); }
    for (const s of snow) { s.y += s.v; if (s.y > H) { s.y = -1; s.x = Math.random() * W; } R('#fff', s.x, s.y, 1, 1); }
  })(performance.now());
}
