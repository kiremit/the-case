'use strict';
/* The collection as a story: animated pages in the app, each one a 1080 by 1920 picture to share.
   Everything that matters sits between y 285 and 1635, so the same page also works cut to 1080 by 1350. */
const reel = (() => {
  const W = 1080, H = 1920, CUT = 285, PH = 1350, END = 6, K = '#1a1033', CREAM = '#fff3d6', YEL = '#ffe27a', RED = '#e23d5b';
  const HUE = { ...Object.fromEntries(Object.entries(TINT).map(([k, v]) => [k, v[0]])), Trainer: '#2fa8a0', Energy: '#8a8fa0', Other: '#a79fb8' };
  const SOUL = { Fire: 'Runs hot. Always has.', Water: 'Calm on top, deep below.', Grass: 'Touches grass, professionally.', Lightning: 'Low sleep, high voltage.', Psychic: 'Knew you would ask.', Fighting: 'Would arm wrestle a bear.', Darkness: 'Lives for the villain arc.', Metal: 'Built different. Literally.', Dragon: 'Main character energy.', Fairy: 'Cute, and a little dangerous.', Colorless: 'Goes with everything.', Trainer: 'Here for the plot.', Energy: 'Fully charged.', Other: 'Hard to put in a box.' };
  const RANK = ['Egg', 'Hatchling', 'Youngster', 'Full grown', 'Legend'];
  let pages = [], at = 0, t0 = 0, held = 0, on = false, post = false, one = null, haul = null, D = null, ims = new Map(), files = new Map(), run = 0;
  const priced = () => mem.get('reelprice', true), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const rise = (t, a, d = .45) => { const k = clamp((t - a) / d); return 1 - (1 - k) ** 3; }, pop = (t, a, d = .4) => { const k = clamp((t - a) / d); return k <= 0 ? 0 : k < .6 ? k / .6 * 1.14 : 1.14 - (k - .6) / .4 * .14; };
  const plain = s => String(s).replace(/f(?=[filt])/g, 'f\u200c');
  function txt(g, s, x, y, size, { c = '#fff', font = 'BC', align = 'left', max = 0, sh = '', k = 1, d = Math.max(4, size * .055) } = {}) {
    if (k <= 0) return size; s = plain(s); const set = () => { g.font = `${font === 'B' ? 500 : 700} ${size}px ${font === 'PX' ? 'PX, BC' : font}, sans-serif`; }; set(); if (max) { const w = g.measureText(s).width; if (w > max) { size *= max / w; d *= max / w; set(); } }
    g.save(); g.translate(x, y); if (k !== 1) { g.translate(0, -size * .35); g.scale(k, k); g.translate(0, size * .35); } g.textAlign = align; g.textBaseline = 'alphabetic'; if (sh) { g.fillStyle = sh; g.fillText(s, d, d); } g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); return size;
  }
  /* long names break into two lines before they get tiny */
  function lines(g, s, size, max) { g.font = `700 ${size}px BC, sans-serif`; const w = s.split(' '); if (g.measureText(plain(s)).width <= max || w.length < 2) return [s]; let best = [s], m = 1e9; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), q = Math.max(g.measureText(a).width, g.measureText(b).width); if (q < m) { m = q; best = [a, b]; } } return best; }
  const box = (g, x, y, w, h, c, s = 14) => { g.fillStyle = c; g.fillRect(x + s, y, w - 2 * s, h); g.fillRect(x, y + s, w, h - 2 * s); };
  /* a small canvas blown up without smoothing */
  const lows = new Map(); function low(g, key, w, h, z, x, y, fn) { let c = lows.get(key); if (!c || c.width !== w || c.height !== h) { c = canvas(w, h); lows.set(key, c); } const q = c.getContext('2d'); q.clearRect(0, 0, w, h); fn(q); g.imageSmoothingEnabled = false; g.drawImage(c, x, y, w * z, h * z); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; }
  function buddy(g, x, y, z, dir, t, pose = {}) { const s = pal.now(), f = Math.floor(t * 10), p = { eye: f % 34 < 2 ? 'shut' : 'cool', sway: (f >> 1) % 3 - 1, ...pose }, o = pal.shape(s, p, 1); g.fillStyle = '#0004'; g.fillRect(x + o.W * z * .12, y, o.W * z * .74, z); low(g, 'pal', o.W + 2, o.H + 2, z, x, y - (o.H + 1) * z, q => pal.paint(q, 1, o.H + 1, s, dir, p)); return o; }
  const wide = z => pal.shape(pal.now(), {}, 1).W * z;
  function photo(g, c, cx, cy, w, rot = 0, k = 1, big = false) {
    if (k <= 0) return; const h = w * 88 / 63, r = w * .045, im = ims.get(c.id + (big ? 'b' : 't')) || ims.get(c.id + 't'); g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(k, k);
    const path = (d = 0) => { g.beginPath(); if (g.roundRect) g.roundRect(-w / 2 + d, -h / 2 + d, w, h, r); else g.rect(-w / 2 + d, -h / 2 + d, w, h); }; path(w * .035); g.fillStyle = '#0005'; g.fill(); path(); g.fillStyle = CREAM; g.fill();
    if (im) { g.save(); path(); g.clip(); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); } else { const L = lines(g, c.name, w * .17, w * .84); L.forEach((s, i) => txt(g, s, -w * .42, -h * .36 + i * w * .17, w * .17, { c: K, max: w * .84 })); } g.restore();
  }
  const rays = (g, cx, cy, a, b, t, n = 12) => { g.fillStyle = a; g.fillRect(0, 0, W, H); g.fillStyle = b; for (let i = 0; i < n; i++) { const q = i / n * 6.283 + t * .06, d = 6.283 / n / 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(q) * 2200, cy + Math.sin(q) * 2200); g.lineTo(cx + Math.cos(q + d) * 2200, cy + Math.sin(q + d) * 2200); g.fill(); } };
  const sign = (g, c = '#fff') => txt(g, savedTitle(), W / 2, 372, 46, { c, font: 'PX', align: 'center', max: 700 });

  function night(g, t, floor) { low(g, 'sky', 135, 240, 8, 0, 0, q => {
    const B = ['#1d1245', '#27174f', '#3d1f66', '#5c2a70', '#8a3568', '#c24a63', '#ee6f5b', '#ff9a5c'], e = [0, 58, 84, 106, 124, 140, 154, 166]; B.forEach((c, i) => { q.fillStyle = c; q.fillRect(0, e[i], 135, 240); if (i) { q.fillStyle = c; for (let x = 0; x < 135; x += 2) { q.fillRect(x, e[i] - 1, 1, 1); q.fillRect(x + 1, e[i] - 3, 1, 1); } } });
    q.fillStyle = '#fff'; for (let i = 0; i < 40; i++) if ((i * 7 + Math.floor(t * 3)) % 9) q.fillRect(i * 53 % 135, i * 31 % 96, 1, 1); q.fillStyle = '#ffd977'; for (let y = -24; y < 1; y++) { const w = Math.round(Math.sqrt(576 - y * y)); q.fillRect(67 - w, 178 + y, w * 2, 1); }
    q.fillStyle = '#4a2a6b'; for (let x = 0; x < 135; x++) { const h = 12 + Math.round(6 * Math.sin(x * .07) + 4 * Math.sin(x * .19 + 2)); q.fillRect(x, floor - h, 1, h); } q.fillStyle = '#f4f0ff'; q.fillRect(0, floor, 135, 240); q.fillStyle = '#c9c4ec'; for (let i = 0; i < 60; i++) q.fillRect(i * 37 % 135, floor + 3 + i * 13 % 40, 3, 1);
    if (SEASON) { drawFir(q, 113, floor + 2, 0, Math.floor(t * 12)); drawGift(q, 90, floor + 3, 1); } else drawOak(q, 115, floor + 2, 0); drawVin(q, 62, floor + 3, 1, { step: t < 5 ? Math.floor(t * 5) % 2 : 0, hat: SEASON });
    q.fillStyle = '#fff'; if (SEASON) for (let i = 0; i < 46; i++) q.fillRect((i * 29 + Math.sin(t + i) * 3 + 135) % 135, (i * 47 + t * (9 + i % 7)) % floor, 1, 1); }); }

  /* ---------- the pages ---------- */
  const P = {
    cover(g, t) {
      night(g, t, 193); const L = savedTitle().split(' '), k = pop(t, .1); if (L.length === 2) L.forEach((s, i) => txt(g, s, W / 2, 430 + i * 150, 170, { c: CREAM, font: 'PX', align: 'center', max: 900, sh: RED, d: 10, k: pop(t, .1 + i * .15) })); else txt(g, savedTitle(), W / 2, 500, 170, { c: CREAM, font: 'PX', align: 'center', max: 900, sh: RED, d: 10, k });
      txt(g, new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), W / 2, 672, 62, { c: YEL, align: 'center', k: rise(t, .6) });
      const T = D.top, X = T.length === 1 ? [[0, 0]] : T.length === 2 ? [[-150, -.12], [150, .12]] : [[-235, -.2], [235, .2], [0, 0]], O = T.length > 2 ? [T[1], T[2], T[0]] : T; O.slice(0, 3).forEach((c, i) => { const q = rise(t, .8 + i * .18, .6), [x, r] = X[i]; photo(g, c, W / 2 + x * q, 1040 + (Math.abs(x) ? 40 : 0) + (1 - q) * 1300, T.length > 2 && i === 2 ? 400 : 350, r * q, 1, true); });
      buddy(g, 70, 1566, 7, 1, t, { step: 0 });
    },
    count(g, t) {
      const w = 236, h = w * 88 / 63, L = D.wall; g.fillStyle = K; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2); g.rotate(-.16); for (let r = -4; r < 5; r++) for (let q = -4; q < 4; q++) { const c = L[(((r + 4) * 8 + (q + 4) * 3) % L.length)], s = (r & 1 ? 1 : -1) * t * 16; photo(g, c, q * (w + 26) + w * .6 + s, r * (h + 26), w); } g.restore(); g.fillStyle = '#1a103359'; g.fillRect(0, 0, W, H);
      const k = pop(t, .15); g.save(); g.translate(W / 2, 960); g.scale(k, k); box(g, -430, -330, 860, 690, K, 22); box(g, -412, -312, 824, 654, RED, 20); g.restore(); if (k < .9) return;
      const n = Math.round(D.n * rise(t, .35, 1.1)); txt(g, n.toLocaleString('en-US'), W / 2, 1000, 400, { c: CREAM, align: 'center', max: 720, sh: '#97203f', d: 14 }); txt(g, D.n === 1 ? 'card' : 'cards', W / 2, 1120, 120, { c: YEL, align: 'center' });
      const s = [D.u !== D.n ? `${D.u} different` : '', D.sets > 1 ? `${D.sets} sets` : ''].filter(Boolean).join(', ') || 'and counting'; txt(g, s, W / 2, 1230, 66, { align: 'center', max: 720, k: rise(t, 1.4) }); txt(g, savedTitle(), W / 2, 730, 46, { c: CREAM, font: 'PX', align: 'center', max: 700 });
    },
    value(g, t) {
      g.fillStyle = '#0e6f6a'; g.fillRect(0, 0, W, H); const pile = x => 30 + 13 * Math.sin(x * .05 + 1) + 5 * Math.sin(x * .21), up = rise(t, .2, 1.6);
      low(g, 'coins', 135, 240, 8, 0, 0, q => { q.fillStyle = '#137f78'; for (let y = 0; y < 240; y += 12) for (let x = y / 12 % 2 * 12; x < 135; x += 24) q.fillRect(x, y, 12, 12); const coin = (x, y, s) => { const w = [5, 3, 1, 3][s]; q.fillStyle = '#a4662a'; q.fillRect(x - w, y - 4, w * 2, 9); q.fillRect(x - w + 1, y - 5, Math.max(1, w * 2 - 2), 11); q.fillStyle = YEL; q.fillRect(x - w + 1, y - 4, Math.max(1, w * 2 - 2), 8); q.fillStyle = '#fff'; if (w > 2) q.fillRect(x - w + 2, y - 3, 1, 5); };
        for (let i = 0; i < 26; i++) { const y = ((i * 61 + t * (46 + i % 5 * 9)) % 300) - 20; if (y > 50 && y < 150) coin(i % 2 ? 5 + i % 3 * 4 : 130 - i % 3 * 4, Math.round(y), (i + Math.floor(t * 9)) % 4); else coin(i * 47 % 131 + 2, Math.round(y), (i + Math.floor(t * 9)) % 4); } for (let r = 0; r < 14; r++) for (let x = -4; x < 140; x += 7) { const Y = 238 - r * 5; if (240 - Y < (pile(x) + 26) * up) coin(x + r % 2 * 3, Y, (x + r) % 5 ? 0 : 1); } });
      sign(g, CREAM); txt(g, 'My cards are worth', W / 2, 540, 92, { align: 'center', k: rise(t, .1) }); const v = D.v * rise(t, .4, 1.5); txt(g, money(D.v >= 1000 ? Math.round(v) : v), W / 2, 830, 330, { c: YEL, align: 'center', max: 960, sh: K, d: 16 });
      const b = Math.floor(D.v / 10); txt(g, b > 1 ? `Or ${b.toLocaleString('en-US')} burritos.` : 'But you cannot put a price on joy.', W / 2, 960, 84, { align: 'center', max: 940, k: rise(t, 1.8) }); if (b > 1) txt(g, 'No regrets.', W / 2, 1050, 84, { align: 'center', k: rise(t, 2.3) });
      const z = 11, hop = t < 5.5 ? Math.abs(Math.sin(t * 5)) * 34 : 0; buddy(g, W / 2 - wide(z) / 2, 1920 - Math.floor((pile(67) + 26) * up / 5) * 40 - 8 - hop, z, 1, t, { eye: 'happy', mouth: pal.now() ? .7 : 0 });
    },
    jewel(g, t) { hero(g, t, D.top[0], 'My crown jewel'); },
    types(g, t) {
      g.fillStyle = CREAM; g.fillRect(0, 0, W, H); const [a, n] = D.types[0]; g.fillStyle = HUE[a]; g.fillRect(0, 0, W, 470); g.fillRect(0, 1700, W, 300); for (let x = 0; x < W; x += 40) { g.fillRect(x, 470, 20, 20); g.fillRect(x, 1680, 20, 20); } sign(g, '#fff');
      const mix = n < 25 && D.types.length > 3; txt(g, mix ? 'A bit of everything' : `${n}% ${a}`, 80, 690, 220, { c: K, max: 920, k: pop(t, .1) }); txt(g, mix ? `Mostly ${a}, but only just.` : SOUL[a], 84, 785, 66, { c: K, max: 910, k: rise(t, .5) });
      let i = 0; const S = 62, X = 80, Y = 860; for (const [k, p] of D.types) for (let j = 0; j < p; j++, i++) { const q = pop(t, .5 + i * .013, .25), r = 9 - Math.floor(i / 10), c = i % 10, s = 54 * Math.min(1, q); g.fillStyle = HUE[k]; g.fillRect(X + c * S + (54 - s) / 2, Y + r * S + (54 - s) / 2, s, s); if (q >= 1) { g.fillStyle = '#ffffff55'; g.fillRect(X + c * S, Y + r * S, 54, 10); } }
      D.types.slice(0, 7).forEach(([k, p], j) => { const y = Y + 40 + j * 86, q = rise(t, .9 + j * .12); g.globalAlpha = q; g.fillStyle = HUE[k]; g.fillRect(730, y - 34, 40, 40); txt(g, k, 788, y, 52, { c: K, max: 160 }); txt(g, p + '%', 1016, y, 52, { c: K, align: 'right' }); g.globalAlpha = 1; });
    },
    five(g, t) {
      g.fillStyle = '#0f2f45'; g.fillRect(0, 0, W, H); g.fillStyle = '#14405c'; for (let y = 0; y < H; y += 60) for (let x = y / 60 % 2 * 60; x < W; x += 120) g.fillRect(x, y, 60, 60); const L = D.top.slice(0, 5); sign(g, CREAM); txt(g, D.v && priced() ? `Top ${L.length} by value` : `My top ${L.length}`, 70, 520, 128, { c: YEL, sh: K, max: 940, k: pop(t, .1) });
      const s = 208; L.forEach((c, i) => { const j = L.length - 1 - i, q = rise(t, .3 + j * .22, .5), x = (1 - q) * 1200, y = 590 + i * s, p = price(c), P2 = priced() && p != null; g.fillStyle = '#8a3f2c'; g.fillRect(x + 60, y + 180, 960, 14); g.fillStyle = '#f0a05a'; g.fillRect(x + 60, y + 168, 960, 14); txt(g, String(i + 1), x + 110, y + 146, 130, { c: i ? CREAM : YEL, align: 'center' }); photo(g, c, x + 250, y + 84, 118);
        const w = P2 ? 390 : 640, N = lines(g, c.name, 68, w); N.forEach((l, m) => txt(g, l, x + 340, y + (N.length > 1 ? 66 : 90) + m * 58, 68, { max: w })); txt(g, [c.set, c.no].filter(Boolean).join(', '), x + 340, y + (N.length > 1 ? 160 : 140), 32, { c: '#a9d3df', font: 'B', max: w }); if (P2) { box(g, x + 760, y + 40, 260, 100, i ? CREAM : YEL, 10); txt(g, p >= 1000 ? money(p) : money(p), x + 890, y + 114, 80, { c: K, align: 'center', max: 225 }); } });
    },
    pet(g, t) {
      const s = pal.now(), c = TINT[pal.type()] || TINT.Water, z = s === 1 ? 26 : s === 4 ? 17 : 20, o = pal.shape(s, {}, 1), nm = pal.name(); rays(g, W / 2, 1050, c[2], c[0] + '66', t, 10); g.fillStyle = K; g.fillRect(0, 1340, W, H); g.fillStyle = c[1]; g.fillRect(0, 1340, W, 14); sign(g); txt(g, s ? `Meet ${nm}` : 'Any day now', W / 2, 530, 150, { c: YEL, align: 'center', max: 940, sh: K, k: pop(t, .1) });
      const roar = t > 1.2 && t < 2.4 || t > 5; buddy(g, W / 2 - o.W * z / 2, 1340 - (t < 1 ? Math.abs(Math.sin(t * 6)) * 60 : 0), z, 1, t, { mouth: s && roar ? 1 : 0 });
      txt(g, RANK[s], W / 2, 1460, 104, { align: 'center', k: rise(t, .7) }); const f = pal.rec().fed || 0; txt(g, !s ? `This egg needs more ${{ dave: 'cards', chonk: 'food', ace: 'games' }[pal.id()]}.` : pal.id() === 'chonk' ? `${f} meals so far. Still hungry.` : pal.id() === 'ace' ? `${pal.rec().xp || 0} XP. Raised on video games.` : f ? `Raised on ${D.n} cards. Ate ${f} of them.`.replace(/(\d+) cards\. Ate (\d+) of them/, (_, a, b) => `${+a + +b} cards. Ate ${b} of them`) : `Raised on ${D.n} cards. Ate none. Yet.`, W / 2, 1550, 62, { c: c[1], align: 'center', max: 940, k: rise(t, 1.1) });
    },
    recap(g, t) {
      g.fillStyle = '#ffd23f'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffc21f'; for (let y = 0; y < H; y += 45) g.fillRect(0, y, W, 20); box(g, 62, 322, 976, 1286, '#c88a00', 26); box(g, 46, 306, 976, 1286, K, 26); box(g, 62, 322, 944, 1254, CREAM, 20);
      txt(g, savedTitle(), W / 2, 440, 110, { c: RED, font: 'PX', align: 'center', max: 850, k: pop(t, .05) }); g.save(); g.beginPath(); g.rect(62, 480, 944, 470); g.clip(); const hue = D.top[0].hue ?? 265; g.fillStyle = `hsl(${hue} 60% 42%)`; g.fillRect(62, 480, 944, 470); g.fillStyle = `hsl(${hue} 62% 50%)`; for (let i = 0; i < 12; i++) if (i % 2) g.fillRect(62 + i * 79, 480, 79, 470);
      const T = [], m = (Math.min(5, D.top.length) - 1) / 2; D.top.slice(0, 5).forEach((c, i) => i % 2 ? T.unshift(c) : T.push(c)); T.map((c, i) => [c, i]).sort((a, b) => Math.abs(b[1] - m) - Math.abs(a[1] - m)).forEach(([c, i], n) => { const q = rise(t, .2 + n * .12, .5), d = i - m; photo(g, c, W / 2 - 6 + d * (T.length > 3 ? 158 : 230), 745 + Math.abs(d) * 26 + (1 - q) * 700, 262, d * .1, 1, true); }); g.restore();
      const V = [[D.n.toLocaleString('en-US'), D.n === 1 ? 'card' : 'cards']]; if (D.v && priced()) V.push([D.v >= 1000 ? money(D.v) : '$' + Math.round(D.v), 'total value']); else if (D.sets) V.push([String(D.sets), D.sets === 1 ? 'set' : 'sets']); if (D.types.length) V.push([D.types[0][0], 'top type']);
      const w = 860 / V.length; V.forEach(([a, b], i) => { const x = 104 + w * i + w / 2, q = pop(t, .7 + i * .18); txt(g, a, x, 1100, 130, { c: K, align: 'center', max: w - 56, k: q }); txt(g, b, x, 1160, 44, { c: '#6b5a86', align: 'center', k: Math.min(1, q) }); if (i) { g.fillStyle = '#1a103322'; g.fillRect(104 + w * i - 3, 1010, 6, 150); } });
      g.fillStyle = K; g.fillRect(104, 1204, 860, 6); const o = pal.shape(pal.now(), {}, 1), z = Math.floor(Math.min(330 / o.W, 300 / o.H)), c = D.top[0], p = price(c); buddy(g, 960 - o.W * z, 1540, z, -1, t, { mouth: pal.now() && t > 1.6 ? .7 : 0, eye: t > 1.6 ? 'happy' : 'cool' });
      txt(g, 'Crown jewel', 104, 1286, 52, { c: '#6b5a86', k: rise(t, 1.1) }); const N = lines(g, c.name, 96, 500); N.forEach((l, i) => txt(g, l, 104, 1376 + i * 82, 96, { c: K, max: 500, k: rise(t, 1.2) })); if (p != null && priced()) txt(g, money(p), 104, 1376 + N.length * 82 + 14, 92, { c: RED, max: 460, k: rise(t, 1.35) }); else txt(g, c.set || '', 104, 1376 + N.length * 82, 46, { c: '#6b5a86', max: 480 });
    }
  };
  /* one card, big: the crown jewel page and the picture of a single card */
  function hero(g, t, c, head) {
    const h = c.hue ?? 265, p = price(c); rays(g, W / 2, 880, `hsl(${h} 62% 30%)`, `hsl(${h} 66% 38%)`, t); sign(g, '#fff'); txt(g, head, W / 2, 500, 118, { c: YEL, align: 'center', max: 940, sh: K, k: pop(t, .1) });
    const q = rise(t, .3, .8), sx = Math.cos((1 - q) * 9.42); g.save(); g.translate(W / 2, 930); g.scale(Math.max(.04, Math.abs(sx)), 1); if (sx > 0) photo(g, c, 0, 0, 540, -.035, 1, true); else { g.rotate(-.035); box(g, -270, -377, 540, 754, CREAM, 18); box(g, -246, -353, 492, 706, TINT[c.type]?.[0] || '#3fb8b0', 14); } g.restore();
    if (t > 1) { const A = TINT[c.type] || [YEL, '#fff', YEL]; for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 400 + i * 53 % 190, y = 930 + Math.sin(a) * r * 1.12, tw = (i + Math.floor(t * 4)) % 4; if (!tw || y > 1290 || y < 570) continue; const x = W / 2 + Math.cos(a) * r, s = 8 * tw; g.fillStyle = i % 2 ? A[1] : '#fff'; g.fillRect(x - s / 2, y - s * 1.5, s, s * 3); g.fillRect(x - s * 1.5, y - s / 2, s * 3, s); } }
    const show = priced() && p != null, z = Math.max(6, Math.floor(290 / pal.shape(pal.now(), {}, 1).W)), room = 900 - wide(z) - 20; const N = lines(g, c.name, 104, room), y0 = N.length > 1 ? 1412 : 1440; N.forEach((l, i) => txt(g, l, 84, y0 + i * 84, 104, { max: room, sh: K, k: rise(t, 1) })); if (show) txt(g, money(p), 84, y0 + (N.length - 1) * 84 + 118, 128, { c: YEL, max: room, sh: K, k: pop(t, 1.3) }); else txt(g, [c.set, c.no].filter(Boolean).join(', '), 84, y0 + (N.length - 1) * 84 + 66, 48, { font: 'B', max: room });
    const rich = p >= 50; buddy(g, 1000 - wide(z), 1590 - (rich && t < 5.5 ? Math.abs(Math.sin(t * 5)) * 26 : 0), z, -1, t, { eye: rich ? 'happy' : t > 1 && t < 2.2 ? 'wide' : 'cool', mouth: pal.now() && t > 1.6 ? .6 : 0 });
  }

  /* five cards out of one pack */
  function pull(g, t) {
    const c = one, h = c.hue ?? 265, v = haul.reduce((a, x) => a + (price(x) || 0), 0), show = priced() && v > 0; rays(g, W / 2, 900, `hsl(${h} 58% 26%)`, `hsl(${h} 62% 34%)`, t); sign(g); txt(g, 'Look what I pulled', W / 2, 510, 124, { c: YEL, align: 'center', max: 940, sh: K, k: pop(t, .1) });
    const O = haul.slice(0, -1), X = [[-330, -.2, 60], [330, .2, 60], [-190, -.1, 10], [190, .1, 10]].slice(O.length > 2 ? 0 : 2); O.slice(0, 4).forEach((x, i) => { const q = rise(t, .3 + i * .16, .5), [dx, r, dy] = X[i]; photo(g, x, W / 2 + dx * q, 880 + dy + (1 - q) * 1200, 300, r * q, 1, true); }); photo(g, c, W / 2, 940, 440, -.02, pop(t, 1), true);
    const z = Math.max(6, Math.floor(280 / pal.shape(pal.now(), {}, 1).W)), room = 900 - wide(z) - 20, N = lines(g, c.name, 88, room); N.forEach((l, i) => txt(g, l, 84, (N.length > 1 ? 1400 : 1440) + i * 74, 88, { max: room, sh: K, k: rise(t, 1.2) })); if (show) txt(g, `${money(v)} pack`, 84, 1582, 100, { c: YEL, max: room, sh: K, k: pop(t, 1.5) }); buddy(g, 1000 - wide(z), 1590, z, -1, t, { eye: 'happy', mouth: pal.now() && t > 1.5 ? .7 : 0 });
  }

  /* ---------- numbers and pictures ---------- */
  function sums() {
    const by = {}, n = cards.reduce((a, c) => a + c.qty, 0), v = cards.reduce((a, c) => a + c.qty * (price(c) || 0), 0), top = [...cards].sort((a, b) => (price(b) || 0) - (price(a) || 0) || b.added - a.added); let m = 0; for (const c of cards) if (c.type) { const k = HUE[c.type] ? c.type : 'Other'; by[k] = (by[k] || 0) + c.qty; m += c.qty; }
    const L = Object.entries(by).map(([k, q]) => [k, Math.floor(q / m * 100), q / m * 100 % 1]).sort((a, b) => by[b[0]] - by[a[0]]); let left = m ? 100 - L.reduce((a, x) => a + x[1], 0) : 0; for (const x of [...L].sort((a, b) => b[2] - a[2])) if (left-- > 0) x[1]++;
    return { n, v, top, u: cards.length, sets: new Set(cards.map(c => c.set).filter(Boolean)).size, types: L.filter(x => x[1]).map(x => [x[0], x[1]]), typed: m, wall: [...cards].sort((a, b) => !!b.thumb - !!a.thumb).slice(0, 40) };
  }
  const load = async (c, big) => { const k = c.id + (big ? 'b' : 't'), u = pic(c, big); if (!u || ims.has(k)) return; try { const i = new Image(); i.src = u; await i.decode(); const cv = toCv(i); ims.set(k, big ? cv : cv.width > 260 ? smaller(cv, 260) : cv); } catch {} };
  const plan = () => haul ? ['haul'] : one ? ['single'] : ['cover', 'count', D.v >= 1 && priced() && 'value', D.v && 'jewel', D.typed > 2 && 'types', D.u > 2 && 'five', 'pet', 'recap'].filter(Boolean);
  function paintPage(g, id, t, k, crop) { g.setTransform(k, 0, 0, k, 0, crop ? -CUT * k : 0); g.globalAlpha = 1; if (id === 'haul') pull(g, t); else if (id === 'single') hero(g, t, one, 'Look what I got'); else P[id](g, t); g.setTransform(1, 0, 0, 1, 0, 0); }
  const key = id => id + (post ? 'p' : 's') + (priced() ? 1 : 0);
  /* pictures are made ahead of the tap, because iPhones only open the share sheet right after one */
  async function file(id) {
    const k = key(id), crop = post, me = run; if (files.has(k)) return files.get(k); const cv = canvas(W, crop ? PH : H); paintPage(cv.getContext('2d'), id, END, 1, crop); const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .93)); cv.width = cv.height = 0; if (!b) throw Error('no picture');
    const slug = (haul ? 'my pack' : one ? one.name : savedTitle()).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cards', f = new File([b], `${slug}${one ? '' : '-' + (pages.indexOf(id) + 1)}.jpg`, { type: 'image/jpeg' }); if (me === run) files.set(k, f); return f;
  }
  async function send(ids, btn) {
    const was = btn.dataset.w, all = $('reel').querySelectorAll('.rb button'); all.forEach(b => b.disabled = true); held = held || performance.now(); let F;
    try { if (!ids.every(i => files.has(key(i)))) btn.textContent = 'One moment...'; F = []; for (const i of ids) F.push(await file(i)); } catch { toast('Could not make the picture. Try again.'); all.forEach(b => b.disabled = false); btn.textContent = was; go(); return; }
    all.forEach(b => b.disabled = false); btn.textContent = was;
    if (navigator.canShare?.({ files: F })) { try { await navigator.share({ files: F }); fun.flag('shared'); } catch (e) { if (e.name === 'NotAllowedError') { btn.textContent = 'Ready, tap again'; return; } if (e.name !== 'AbortError') toast('Sharing did not open. Try again.'); } }
    else { for (const f of F) { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9e3); await new Promise(r => setTimeout(r, 150)); } toast(F.length > 1 ? `${F.length} pictures saved` : 'Picture saved'); }
    go();
  }
  /* ---------- the player ---------- */
  const go = () => { if (held && on) { t0 += performance.now() - held; held = 0; } }, len = 6500;
  function turn(i) { if (i >= pages.length) return; at = Math.max(0, i); t0 = performance.now(); held = 0; $('reel').querySelector('.rp').innerHTML = pages.map((_, k) => `<i><b style="transform:scaleX(${k < at ? 1 : 0})"></b></i>`).join(''); const s = $('rs'); s.textContent = s.dataset.w; const me = run, id = pages[at]; setTimeout(() => { if (on && me === run && pages[at] === id) file(id).catch(() => {}); }, 1900); if (!one) beep([[330 + at * 45, 0, .06], [494 + at * 45, .07, .08]], .08, 'triangle', .05); }
  function fit() { const el = $('reel'), cv = el.querySelector('canvas'), r = el.querySelector('.rz').getBoundingClientRect(), a = post ? PH / W : H / W, w = Math.min(r.width, r.height / a); cv.width = 720; cv.height = Math.round(720 * a); cv.style.width = w + 'px'; cv.style.height = w * a + 'px'; }
  function labels() { $('rf').innerHTML = `<span class="${post ? '' : 'on'}">Story</span><span class="${post ? 'on' : ''}">Post</span>`; $('rf').setAttribute('aria-label', 'Size: ' + (post ? 'post' : 'story')); $('rv').innerHTML = `Prices<i class="${priced() ? 'on' : ''}"></i>`; $('rv').setAttribute('aria-label', 'Prices ' + (priced() ? 'shown' : 'hidden')); }
  function loop() {
    if (!on) return; requestAnimationFrame(loop); const cv = $('reel').querySelector('canvas'), now = performance.now(), t = held ? held - t0 : now - t0; if (now - (loop.l || 0) < 30) return; loop.l = now;
    paintPage(cv.getContext('2d'), pages[at], still.matches ? END : t / 1000, 720 / W, post); const b = $('reel').querySelectorAll('.rp b')[at]; if (b && pages.length > 1) b.style.transform = `scaleX(${still.matches ? 1 : clamp(t / len)})`; if (t > len && !still.matches && at < pages.length - 1) turn(at + 1);
  }
  async function open(c, L) {
    if (on || !cards.length) return; one = c || null; haul = L || null; run++; files.clear(); ims.clear(); D = sums(); post = false; pages = plan(); const el = $('reel'); el.hidden = false; document.body.style.overflow = 'hidden'; $('ra').hidden = !!one; el.querySelector('.rp').hidden = !!one; $('rs').textContent = $('rs').dataset.w; labels(); fit(); const cv = el.querySelector('canvas'), g = cv.getContext('2d'); g.fillStyle = '#27174f'; g.fillRect(0, 0, 720, 1280); const me = run;
    await Promise.all([document.fonts.load('700 40px BC'), document.fonts.load('700 40px PX'), document.fonts.load('500 40px B')]).catch(() => {}); for (const x of haul || (one ? [one] : null) || D.top.slice(0, 5)) { await load(x, 1); if (!ims.has(x.id + 'b')) await load(x); } if (!one) for (const x of new Set([...D.top.slice(0, 5), ...D.wall])) await load(x);
    if (me !== run || el.hidden) return; on = true; if (!one) beep(ARP); turn(0); loop();
  }
  function close() { on = false; run++; $('reel').hidden = true; if ($('view').hidden && $('pk').hidden) document.body.style.overflow = ''; files.clear(); ims.clear(); lows.clear(); }
  { let down = 0, long = false; const z = $('reel').querySelector('.rz'); z.addEventListener('pointerdown', () => { down = performance.now(); if (on && !held) held = down; });
    const up = e => { if (!down) return; long = performance.now() - down > 350; down = 0; go(); if (e.type === 'pointerup' && !long && on && pages.length > 1) turn(e.clientX < innerWidth * .33 ? at - 1 : at + 1); }; z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up);
    $('rx').onclick = close; $('rs').onclick = () => send([pages[at]], $('rs')); $('ra').onclick = () => send(pages, $('ra')); $('rf').onclick = () => { post = !post; labels(); fit(); turn(at); };
    $('rv').onclick = () => { mem.set('reelprice', !priced()); const id = pages[at]; pages = plan(); labels(); turn(Math.max(0, pages.indexOf(id))); }; $('wrap').onclick = () => open(); $('vs').onclick = () => { if (vl[cur]) open(vl[cur]); }; addEventListener('resize', () => { if (on) fit(); }); addEventListener('keydown', e => { if (!on) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight' && pages.length > 1) turn(at + 1); if (e.key === 'ArrowLeft') turn(at - 1); }); document.addEventListener('visibilitychange', () => { if (!on) return; if (document.hidden) held = held || performance.now(); else go(); }); }
  return { open, close, file, get pages() { return pages; }, set post(v) { post = v; } };
})();
