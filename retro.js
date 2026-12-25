'use strict';
/* Pixel scene for the top of the app, plus the show when a card is added. All artwork here is original. */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const now0 = new Date(), SEASON = now0.getMonth() === 11 || (now0.getMonth() === 0 && now0.getDate() < 7);
const BOT = {
  y: '#ffe27a', k: '#1a1033', o: '#ff7a3d', d: '#d9502a', c: '#bff5ec', t: '#3fb8b0', p: '#fff3d6', r: '#e23d5b', w: '#ffffff',
  hat: ['.ww.........', '.wwrrr......', '...rrrrrr...', '..rrrrrrrr..', '.wwwwwwwwww.'], ant: ['......y.....', '......k.....'],
  /* eyes, feet and card all point to the right, the way he walks */
  body: ['.kkkkkkkkkk.', '.kdooooooook', '.kdcccccccck', '.kdccckcckck', '.kdcccccccck', '.kdooooooook', '.kkkkkkkkkk.', '...kttttkppp', '..kkttttkprp', '...kttttkppp', '...kkkkkkppp'],
  legs: [['...kk..kk...', '...kkk.kkk..'], ['....kkkk....', '....kkkkk...']]
};
/* one robot, standing on row y */
function drawBot(g, x, y, dir, { step = 0, blink = false, hat = false, hand = '' } = {}) {
  const head = hat ? BOT.hat : BOT.ant, rows = [...head, ...BOT.body, ...BOT.legs[step]], h = head.length; y = Math.round(y) - rows.length; x = Math.round(x);
  rows.forEach((r, j) => { for (let i = 0; i < 12; i++) { let k = r[i]; if (k === '.') continue; if (j === h + 3 && blink && k === 'k' && i > 2 && i < 11) k = 'c'; if (hand && j >= h + 7 && j <= h + 10 && i > 8) k = hand; g.fillStyle = BOT[k]; g.fillRect(x + (dir > 0 ? i : 11 - i), y + j, 1, 1); } });
}
/* mini Vinny: swept brown hair, browline glasses, beard, black shirt with a cream collar */
const VIN = {
  c: { k: '#1a1033', h: '#4b2e21', H: '#80512f', s: '#eeb083', S: '#d08f62', g: '#120e1c', w: '#e9f6ff', e: '#2a1712', l: '#ffd7b2', G: '#7d5a4e', b: '#6b432c', B: '#8f5e41', m: '#c9625c', t: '#24212e', T: '#3d394b', c: '#f5e6b8', j: '#4465a0', J: '#2f4778', f: '#f4f0ff', p: '#fff3d6', r: '#e23d5b', y: '#ffe27a', W: '#ffffff', R: '#c22a48' },
  head: ['....kkkkkkk....', '..kkhhHHhhhkk..', '.khhHHhhhhHhhk.', 'khhHhhhhHHhhhhk', 'khHhhhHHhhhhHhk', 'khhhhhhhhhhhhhk', 'khhhhhhhhssshhk', 'khhhssssssssshk', 'kSgggggsgggggsk', 'kSglelggglelgsk', 'kSgllwgsgllwgsk', '.ksGGGsSsGGGsk.', '.kBssbbbbbssBk.', '.kBBsbmmmbsBBk.', '..kBBBBBBBBBk..', '...kkBBBBBkk...'],
  body: ['...kkcccccck...', '..kttTccccTttk.', '.kttttttttttttk', '.kccttttttkpppk', '.kssttttttkprpk', '..kktttttttpppk', '...kjjjjjjjkkk.'],
  bare: ['...kkcccccck...', '..kttTccccTttk.', '.kttttttttttttk', '.kccttttttttcck', '.kssttttttttssk', '..kkttttttttkk.', '...kjjjjjjjk...'],
  legs: [['...kjjjkjjjk...', '...kffk.kffk...'], ['....kjjjjjk....', '....kffkffk....']],
  hat: ['.kkk...........', 'kWWWkkkkkk.....', 'kWWkrrrrrrkk...', '.kkrrrrrrrrrk..', '.krrrrRrrrrrrk.', 'kWWWWWWWWWWWWWk', 'kWWWWWWWWWWWWWk']
};
function drawVin(g, x, y, dir, { step = 0, blink = false, hat = false, hand = '', happy = false } = {}) {
  const rows = [...VIN.head, ...(hand === 't' ? VIN.bare : VIN.body), ...VIN.legs[step]], n = VIN.head.length; y = Math.round(y) - rows.length; x = Math.round(x); const P = (k, i, j) => { g.fillStyle = VIN.c[k]; g.fillRect(x + (dir > 0 ? i : 14 - i), y + j, 1, 1); };
  rows.forEach((r, j) => { for (let i = 0; i < 15; i++) { let k = r[i]; if (k === '.') continue; if (blink && 'elw'.includes(k) && j < n) k = j === 10 ? 'e' : 'l'; if (happy && j === 13 && k === 'm') k = 'W'; if (hand && hand !== 't' && (k === 'p' || k === 'r') && j >= n) k = hand; P(k, i, j); } });
  if (hat) VIN.hat.forEach((r, j) => { for (let i = 0; i < 15; i++) if (r[i] !== '.') P(r[i], i, j - 3); });
}
const LIGHT = ['#ffe27a', '#ff5d6c', '#7fe3ff', '#ffa64d'];
function drawFir(g, x, floor, sway, f) {
  const B = (c, X, Y, w, h) => { g.fillStyle = c; g.fillRect(x + X, floor + Y, w, h); };
  B('#5a2c33', -2, -5, 5, 5); B('#8a4a3a', -2, -5, 2, 5);
  for (let r = 0; r < 31; r++) {
    const t = Math.min(2, r / 10 | 0), q = r - t * 10, w = Math.round(1 + q * .82 + t * 2.4), o = Math.round(sway * (1 - r / 34)), Y = -35 + r;
    B('#175a4c', o - w, Y, w * 2 + 1, 1); B('#2d8f68', o - w, Y, Math.max(1, w - 1), 1); if (q % 4 === 1 && w > 3) B('#49b37c', o - w + 1, Y, 3, 1);
    if (q > 8 && r < 30) { B('#fff', o - w, Y, 4, 1); B('#d5e6ff', o + w - 3, Y, 4, 1); }
  }
  [[-1, -30], [3, -26], [-4, -22], [1, -19], [6, -17], [-7, -13], [-1, -11], [5, -8], [9, -6], [-9, -6], [-4, -6]].forEach(([X, Y], i) => { const on = (i + (f >> 3)) % 3; B(on ? LIGHT[i % 4] : '#7a4a5e', X + Math.round(sway * -Y / 38), Y, 2, 2); });
  const s = Math.round(sway); for (const [X, Y, w] of [[0, -40, 1], [-1, -39, 3], [-3, -38, 7], [-2, -37, 5], [-2, -36, 2], [1, -36, 2]]) B((f >> 3) % 4 ? '#ffe27a' : '#fff', X + s, Y, w, 1);
}
function drawOak(g, x, floor, sway) {
  const B = (c, X, Y, w, h) => { g.fillStyle = c; g.fillRect(x + X + (Y < -16 ? Math.round(sway) : 0), floor + Y, w, h); };
  B('#5a2c33', -2, -15, 5, 15); B('#8a4a3a', -2, -15, 2, 15); B('#5a2c33', -4, -2, 9, 2);
  for (const q of [[-8, -36, 17, 5], [-12, -31, 25, 8], [-13, -23, 27, 7], [-9, -16, 19, 3]]) B('#1f6f5c', ...q);
  for (const q of [[-7, -36, 11, 3], [-11, -31, 12, 5], [-12, -23, 8, 3], [2, -26, 6, 2]]) B('#49b37c', ...q);
  for (const [X, Y] of [[-3, -28], [6, -21], [3, -33], [-8, -19]]) B('#ffbd59', X, Y, 2, 2);
}
const WRAP = [['#e23d5b', '#ffe27a'], ['#3f8fe0', '#fff'], ['#7b4fd0', '#ff9ad5'], ['#ffbd3d', '#e23d5b'], ['#2fa36b', '#fff3d6']];
/* a present, standing on row y */
function drawGift(g, x, y, i) { const [a, b] = WRAP[i % 5]; x = Math.round(x); y = Math.round(y); const B = (c, X, Y, w, h) => { g.fillStyle = c; g.fillRect(x + X, y + Y, w, h); }; B(BOT.k, -1, -8, 10, 8); B(a, 0, -7, 8, 6); B(b, 3, -7, 2, 6); B(b, 0, -5, 8, 1); B(b, 1, -9, 2, 2); B(b, 5, -9, 2, 2); }

const scene = (() => {
  const cv = $('sky'), g = cv.getContext('2d'); let W = 0, H = 0, bg = null, bx = 20, dir = 1, wait = 0, hop = 0, f = 0, last = 0;
  /* the throw: aim, fly, back, fetch */
  let act = '', n = 0, want = false, loud = false, bits = [], prize = null, shake = 0, boom = null, spark = 0;
  let wx = ''; const any2 = L => L[Math.random() * L.length | 0];
  let part = '', party = 0, sun = [0, 0, 17], taps = 0, tapT = 0, star = null;
  const clock = () => { const h = new Date().getHours(); return h >= 6 && h < 10 ? 'morning' : h >= 10 && h < 16 ? 'day' : h >= 16 && h < 20 ? 'dusk' : 'night'; }, SKY = { dusk: ['#27174f', '#3b1d63', '#6a2770', '#a83a6d', '#e25a5a', '#ff8a4c', '#ffbd59'], night: ['#080b26', '#0e1338', '#171d4c', '#232860', '#333473', '#494288', '#66549b'], morning: ['#2c4f94', '#4a72b0', '#7793c6', '#a9acd0', '#dcb7c4', '#ffc3a4', '#ffe0a8'], day: ['#1f62b8', '#2f78c9', '#428dd8', '#5aa2e2', '#78b8ea', '#9bcff1', '#c2e4f7'] };
  let xmas = SEASON, snow = new Date().getMonth() === 11 && new Date().getDate() === 25, flakes = [], white = 0, pile = [], count = 0, lastShake = 0;
  const RANG = [['yyy', 'y..', 'y..'], ['yyy', '..y', '..y'], ['..y', '..y', 'yyy'], ['y..', 'y..', 'yyy']];
  const wave = (x, a, b, s) => Math.sin(x * a + s) * b + Math.sin(x * a * 2.3 + s * 3) * b * .4;
  const tx = () => W - 19, idle = () => ['cam', 'view', 'sheet', 'pop', 'xm', 'inst', 'gift', 'crop'].every(i => $(i).hidden) && !document.hidden;
  function base() {
    W = Math.ceil(innerWidth / 3); H = Math.round(cv.clientHeight / 3); if (!W || !H) return;
    cv.width = W; cv.height = H; bg = canvas(W, H); const q = bg.getContext('2d'), P = (c, x, y, w = 1, h = 1) => { q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), w, h); };
    /* evening sky in flat bands, with dithered edges */
    part = clock(); const S = SKY[part], floor = H - 11, bh = Math.ceil(floor / S.length);
    S.forEach((c, i) => { P(c, 0, i * bh, W, bh + 1); if (i) for (let x = 0; x < W; x += 2) { P(S[i - 1], x, i * bh); P(S[i - 1], x + 1, i * bh + 1); } });
    const sx = Math.round(W * .56), sy = Math.round(floor * .7), R = part === 'night' ? 13 : 17; sun = [sx, sy, R];
    if (part === 'night') { for (let y = -R; y <= R; y++) { const w = Math.round(Math.sqrt(R * R - y * y)); P('#fff6d8', sx - w, sy + y, w * 2); } for (const [x, y, w, h] of [[-6, -5, 5, 3], [3, -1, 6, 4], [-3, 5, 4, 2], [5, -8, 3, 2]]) P('#e6d9b0', sx + x, sy + y, w, h); } else
    for (let y = -R; y <= R; y++) { const w = Math.round(Math.sqrt(R * R - y * y)); if (y > 2 && y % 4 === 0) continue; P(y < -6 ? '#fff0b0' : y < 5 ? '#ffe27a' : '#ffd05e', sx - w, sy + y, w * 2); }
    for (let x = 0; x < W; x++) { const h = Math.round(20 + wave(x, .05, 6, 1)); P('#5b2a6e', x, floor - h, 1, h); if (xmas && h > 22) P('#e9d9ff', x, floor - h, 1, h - 22 > 2 ? 2 : 1); }
    for (let x = 0; x < W; x++) { const h = Math.round(11 + wave(x, .08, 4, 4)); P('#2c2459', x, floor - h, 1, h); if (h > 11) P('#46367d', x, floor - h); }
    for (let i = 0, x = 4; x < W; x += 9 + (i * 7) % 13, i++) { const t = 7 + (i * 5) % 6; for (let k = 0; k < t; k++) P(xmas && k < 2 ? '#cfd8ff' : '#18143c', x - (k >> 1), floor - t + k, (k >> 1) * 2 + 1); }
    P('#18143c', 0, floor - 1, W, 1); P(xmas ? '#f4f8ff' : '#3fb8b0', 0, floor, W, 2); P(xmas ? '#a9c4ee' : '#2a8a8c', 0, floor + 2, W, 1);
    for (let y = 3; y < 11; y++) for (let x = 0; x < W; x++) P(((x >> 2) + (y >> 2)) % 2 ? '#145566' : '#0f4355', x, floor + y);
  }
  function burst(k) { const T = tx(), fl = H - 11; for (let i = 0; i < k; i++) bits.push({ x: T - 13 + Math.random() * 26, y: fl - 34 + Math.random() * 26, v: .5 + Math.random() * .8, p: i, c: xmas ? (i % 3 ? '#fff' : '#49b37c') : i % 4 ? '#49b37c' : '#ffbd59' }); }
  function play() {
    n++; const T = tx(), fl = H - 11, hx = T - 9, hy = fl - 22, sx = bx + 12, sy = fl - 8;
    if (act === 'aim' && n > 5) { act = 'fly'; n = 0; if (loud) beep([[420, 0, .06], [560, .06, .06], [420, .14, .06], [560, .2, .06], [420, .28, .06], [560, .34, .06]], .06, 'triangle', .05); }
    else if (act === 'fly') { const k = Math.min(1, n / 10); boom = { x: sx + (hx - sx) * k, y: sy + (hy - sy) * k - Math.sin(k * Math.PI) * 14 }; if (k === 1) { act = 'back'; n = 0; shake = 10; prize = { x: T - 14, y: fl - 16, t: 0, i: f % 5 }; burst(12); if (loud) beep([[110, 0, .16], [80, .05, .2]], .2, 'sawtooth', .06); } }
    else if (act === 'back') { const k = Math.min(1, n / 10); boom = { x: hx + (sx - hx) * k, y: hy + (sy - hy) * k + Math.sin(k * Math.PI) * 5 }; if (k === 1) { boom = null; act = 'fetch'; n = 0; } }
    else if (act === 'fetch' && prize) { dir = 1; bx += 2; if (bx + 11 >= prize.x || n > 200) { prize = null; act = ''; hop = 9; spark = 8; wait = 9; if (loud) beep([[659, 0], [784, .07], [988, .14, .2]]); loud = false; } }
    if (prize && prize.y < fl) { prize.t++; prize.y = Math.min(fl, prize.y + 1.4); prize.x -= .8; }
  }
  function draw() {
    if (!bg) return; g.drawImage(bg, 0, 0); const floor = H - 11;
    if (part === 'night' && !star && f % 170 === 90) star = { x: W * (.3 + Math.random() * .6), y: 4 + Math.random() * 12, n: 0 }; if (star) { star.n++; for (let i = 0; i < 9; i++) { g.fillStyle = i < 2 ? '#fff' : i < 5 ? '#bcd0ff' : '#7f8fd0'; g.fillRect(Math.round(star.x - star.n * 5 + i * 1.6), Math.round(star.y + star.n * 2.4 - i * .8), i < 2 ? 2 : 1, 1); } if (star.n > 14) star = null; }
    if (part === 'dusk' || part === 'night') for (let i = 0; i < (part === 'night' ? 34 : 16); i++) { const x = (i * 47 + 11) % W, y = (i * 29) % Math.round(floor * .42); if ((f + i * 5) % 24 > 4) { g.fillStyle = i % 3 ? '#c9b6ff' : '#fff'; g.fillRect(x, y, 1, 1); } }
    for (let i = 0; i < 3; i++) { const x = ((i * 61 + f * (.12 + i * .05)) % (W + 40)) - 30, y = 16 + i * 11; g.fillStyle = part === 'night' ? (i ? '#3d4488' : '#5a5fa3') : part === 'dusk' ? (i ? '#ff9c86' : '#ffd0a8') : i ? '#ffffffb0' : '#fff'; for (const [a, b, w] of [[4, 0, 9], [1, 1, 17], [0, 2, 22]]) g.fillRect(Math.round(x + a), y + b, w, 1); }
    wx = party ? '' : Weather.back(g, W, H, floor, f, () => { if (Math.random() < .5 && idle()) pal.speak(any2(pal.type() === 'Lightning' ? ['Again! Again!', 'That was my cousin.'] : ['I am not scared!', 'Was that you?', 'Hold my paw. Now.']), 2200); });
    const sway = shake ? (shake % 2 ? 1 : -1) * (shake > 4 ? 3 : 1.5) : 0; if (shake) shake--;
    (xmas ? drawFir : drawOak)(g, tx(), floor, sway, f);
    for (const p of pile) { if (p.y < floor + p.z) { p.v += .35; p.y = Math.min(floor + p.z, p.y + p.v); p.x += p.d; if (p.y === floor + p.z && p.v > 1.6) { p.v *= -.35; p.y += p.v; p.d *= .5; } } drawGift(g, p.x, p.y, p.i); }
    bits = bits.filter(l => (l.y += l.v) < floor); for (const l of bits) { g.fillStyle = l.c; g.fillRect(Math.round(l.x + Math.sin((l.y + l.p) * .5) * 2), Math.round(l.y), l.p % 3 ? 1 : 2, 1); }
    if (prize) { if (xmas) drawGift(g, prize.x, prize.y, prize.i); else { const x = Math.round(prize.x), y = Math.round(prize.y) - 8, a = prize.y >= floor ? 0 : (prize.t >> 1) % 2; g.fillStyle = BOT.k; g.fillRect(x - 1, y - 1, a ? 5 : 7, 9); g.fillStyle = BOT.p; g.fillRect(x, y, a ? 3 : 5, 7); g.fillStyle = BOT.r; g.fillRect(x + 1, y + 1, a ? 1 : 3, 3); } }
    const moving = !wait && !calm.matches && (!act || act === 'fetch'), step = moving ? (f >> 1) % 2 : 0, jump = party ? Math.round(Math.abs(Math.sin(f * .55)) * 9) : hop ? Math.round(Math.sin(hop / 9 * Math.PI) * 13) : 0;
    if (party) disco(floor);
    drawVin(g, bx, floor + 1 - jump, party ? (f >> 3) % 2 ? 1 : -1 : dir, { step, blink: f % 34 < 2, hat: xmas, happy: !!(party || hop), hand: act === 'aim' ? 'y' : act && act !== 'fetch' ? 't' : '' });
    pal.draw(g, { floor, f, bx, dir, W, step: calm.matches ? 0 : f >> 1, snow, party });
    if (wx && !snow) { if (!boom && !party) Weather.umbrella(g, bx + (dir > 0 ? 13 : 1), floor - 9 - jump, ['#e23d5b', '#fff3d6'], 19); const a = pal.spot(); if (a && pal.now() && !a.busy && pal.type() !== 'Water') Weather.umbrella(g, a.x, floor - 1, ['#ffe27a', '#2f9f9c'], a.h + 3); }
    if (boom) RANG[f % 4].forEach((q, y) => [...q].forEach((k, x) => { if (k === 'y') { g.fillStyle = x + y === 2 ? '#fff' : '#ffe27a'; g.fillRect(Math.round(boom.x) + x * 2 - 3, Math.round(boom.y) + y * 2 - 3, 2, 2); } }));
    if (spark) { spark--; for (let i = 0; i < 8; i++) { const a = i * .785, d = (8 - spark) * 1.6; g.fillStyle = i % 2 ? '#fff' : '#ffe27a'; g.fillRect(Math.round(bx + 6 + Math.cos(a) * d), Math.round(floor - 12 - jump + Math.sin(a) * d), 1, 1); } }
    if (!party) Weather.front(g, W, floor, snow, f);
    if (snow) {
      if (flakes.length < 90) flakes.push({ x: Math.random() * W, y: -2, v: .5 + Math.random() * .9, p: Math.random() * 6, s: Math.random() < .25 ? 2 : 1 });
      white = Math.min(4, white + .012); g.fillStyle = '#fff'; for (let x = 0; x < W; x++) { const h = Math.round(white + Math.sin(x * .3) * .6); if (h > 0) g.fillRect(x, floor - h + 1, 1, h); }
      for (const k of flakes) { k.y += k.v; k.x += Math.sin(f * .08 + k.p) * .4; if (k.y > floor) { k.y = -2; k.x = Math.random() * W; } g.fillRect(Math.round(k.x), Math.round(k.y), k.s, k.s); }
    }
  }
  /* the second secret: tap the sun or the moon five times */
  function disco(floor) {
    const C = ['#ff5d6c', '#ffe27a', '#7ff0dd', '#b05fd0', '#5dc8ff', '#8fd45a'], k = Math.min(1, (190 - party) / 14, party / 10), bx2 = sun[0], by = Math.round(-14 + k * 34); g.fillStyle = `rgba(10,6,35,${.62 * k})`; g.fillRect(0, 0, W, floor);
    g.globalAlpha = .3 * k; for (let i = 0; i < 7; i++) { const a = Math.sin(f * .07 + i * .9) * 1.15 + (i - 3) * .28; g.fillStyle = C[(i + (f >> 3)) % 6]; g.beginPath(); g.moveTo(bx2, by); g.lineTo(bx2 + Math.tan(a - .07) * (floor - by), floor); g.lineTo(bx2 + Math.tan(a + .07) * (floor - by), floor); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = '#8d8aa3'; g.fillRect(bx2, 0, 1, by - 7); for (let y = -7; y <= 7; y++) { const w = Math.round(Math.sqrt(49 - y * y)); for (let x = -w; x < w; x++) { g.fillStyle = (x + y + (f >> 1)) % 3 ? '#cfd6ee' : (x * 3 + y * 5 + f) % 7 ? '#8f9ac4' : '#fff'; g.fillRect(bx2 + x, by + y, 1, 1); } }
    for (let x = 0; x < W; x += 8) { g.fillStyle = C[(x / 8 + (f >> 2)) % 6]; g.fillRect(x, floor, 8, 4); g.fillStyle = C[(x / 8 + 3 + (f >> 2)) % 6]; g.fillRect(x, floor + 4, 8, 7); } for (let i = 0; i < 8; i++) { const n = (f * 1.1 + i * 23) % 70, x = (i * 31 + 9) % W; g.fillStyle = C[i % 6]; g.fillRect(x + 3, Math.round(floor - 8 - n), 1, 6); g.fillRect(x + 1, Math.round(floor - 3 - n), 3, 2); g.fillRect(x + 3, Math.round(floor - 8 - n), 3, 1); }
  }
  function sunTap() {
    const t = performance.now(); taps = t - tapT < 1500 ? taps + 1 : 1; tapT = t; beep([[440 + taps * 110, 0, .06], [660 + taps * 110, .05, .08]], .07, 'triangle', .06); if (taps < 5 || party) return; taps = 0; party = 190; navigator.vibrate?.([30, 40, 30, 40, 60]); fun.flag('party');
    /* an own little tune, bass and lead */
    const N = [], L = [], bass = [131, 131, 156, 156, 175, 175, 196, 117], lead = [523, 0, 622, 523, 0, 698, 622, 523, 784, 0, 698, 622, 0, 523, 466, 523]; for (let i = 0; i < 48; i++) { N.push([bass[(i >> 2) % 8] * (i % 2 ? 2 : 1), i * .23, .13]); const m = lead[i % 16]; if (m && i > 3) L.push([m * (i > 31 ? 1.122 : 1), i * .23, .11]); } beep(N, .13, 'square', .04); beep(L, .11, 'triangle', .07);
  }
  function tick(t) {
    requestAnimationFrame(tick);
    if (t - last < (party || wx || star || act || want || shake || pile.some(p => p.y < H - 11) ? 65 : 110) || document.hidden || scrollY > 260 || document.querySelector('.full:not([hidden])')) return; last = t; f++; if (party) party--; if (f % 200 === 0 && clock() !== part) base();
    if (hop) hop--; if (wait) wait--; else if (act) play();
    else if (want) { if (bx > W * .4) { dir = -1; bx -= 2; } else { want = false; act = 'aim'; n = 0; dir = 1; } }
    else if (!calm.matches) { if (f % 260 === 60) want = true; bx += dir * 1.1; if (bx > W - 52) dir = -1; if (bx < 3) dir = 1; if (f % 90 === 0 && !want) wait = 14; }
    if (calm.matches && f > 1 && !hop && !shake && !bits.length && !pile.some(p => p.y < H - 11)) return; draw();
  }
  /* the secret: shake the tree by hand or shake the phone. Snow after 4, the message after 8 */
  const BELL = [523, 587, 659, 784, 880, 988, 1175, 1319];
  function shakeTree() {
    const t = performance.now(); if (t - lastShake < 260 || !idle()) return; if (t - lastShake > 7000) count = 0; lastShake = t;
    if (!xmas) { xmas = true; base(); }
    count++; shake = 10; burst(8); pile.push({ x: tx() - 14 + Math.random() * 22, y: H - 30, v: 0, d: Math.random() * 1.6 - 1.1, z: (pile.length * 2) % 3, i: count + pile.length }); if (pile.length > 7) pile.shift();
    beep([[BELL[Math.min(7, count - 1)], 0, .22], [BELL[Math.min(7, count - 1)] * 2, .02, .16]], .2, 'triangle', .07); navigator.vibrate?.(20);
    if (count === 4) snow = true;
    if (count >= 8) { count = 0; hop = 9; setTimeout(() => { if (idle()) greet(); }, 900); }
  }
  let feel = false, moved = 0, prev = null;
  const onMove = e => { const a = e.accelerationIncludingGravity; if (!a || a.x == null) return; if (prev && Math.abs(a.x - prev.x) + Math.abs(a.y - prev.y) + Math.abs(a.z - prev.z) > 24 && idle()) { if (scrollY > 120) scrollTo({ top: 0 }); shakeTree(); } prev = { x: a.x, y: a.y, z: a.z }; };
  async function askMotion() {
    if (feel || !self.DeviceMotionEvent) return; feel = true;
    try { if (!DeviceMotionEvent.requestPermission || await DeviceMotionEvent.requestPermission() === 'granted') addEventListener('devicemotion', onMove); } catch { feel = false; }
  }
  if (self.DeviceMotionEvent && !DeviceMotionEvent.requestPermission) askMotion();
  const onTree = e => { const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H; return x > W - 38 && y > H - 54; };
  let rub = null;
  cv.addEventListener('pointerdown', e => { if (!onTree(e)) return; rub = { x: e.clientX, d: 0 }; cv.setPointerCapture?.(e.pointerId); shakeTree(); });
  cv.addEventListener('pointermove', e => { if (!rub) return; const d = e.clientX - rub.x; if (Math.abs(d) < 14) return; const s = Math.sign(d); if (s !== rub.d) { rub.d = s; shakeTree(); } rub.x = e.clientX; });
  for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { rub = null; });
  cv.onclick = e => { const r = cv.getBoundingClientRect(); const X = (e.clientX - r.left) / r.width * W, Y = (e.clientY - r.top) / r.height * H; if (pal.hit(X, Y, H - 11)) return; if (Math.hypot(X - sun[0], Y - sun[1]) < sun[2] + 3 && !calm.matches) { sunTap(); return; } if (onTree(e)) { askMotion(); return; } if (Y < H * .46) { /* a tap in the sky changes the weather */ const w = Weather.turn(), P = pal.type(); setTimeout(() => { if (idle()) pal.speak({ rain: P === 'Water' ? 'Finally, some rain!' : P === 'Fire' ? 'Hey! I am a fire type!' : 'Oh no, my hair!', storm: 'Uh oh...', clear: 'Much better.' }[w], 2400); }, 500); draw(); return; } if (calm.matches || act || want) { hop = 9; beep([[523, 0], [784, .07]], .07); return; } wait = 0; want = loud = true; };
  addEventListener('resize', () => { if (Math.ceil(innerWidth / 3) !== W) { base(); draw(); } });
  base(); draw(); requestAnimationFrame(tick);
  return { motion: askMotion, hop: () => { hop = 9; if (!calm.matches && !act) want = true; } };
})();

/* ---------- the Christmas message ---------- */
/* found = he shook the tree himself. Otherwise it comes once after the Christmas update */
function greet(found = true, then = null) {
  if (found) fun.flag('shake'); const el = $('xm'), cv = el.querySelector('canvas'), g = cv.getContext('2d'); el.hidden = false; el.classList.remove('out'); document.body.style.overflow = 'hidden';
  const Z = 3, W = cv.width = Math.ceil(innerWidth / Z), H = cv.height = Math.ceil(el.clientHeight / Z), floor = ($('xmok').hidden = false, Math.round($('xmok').offsetTop / Z) - 22), still = calm.matches; let f = 0, last = 0, on = true, rung = false;
  /* fireworks: quiet ones by themselves, and one wherever he taps */
  const FW = [['#ffe27a', '#fff6c2'], ['#ff5d6c', '#ffc2c8'], ['#7ff0dd', '#d6fff6'], ['#b89aff', '#e6dbff'], ['#ff9a3d', '#ffe0b0'], ['#6fd66b', '#d3ffd0']], up = [], sp = []; let col = 0;
  const rocket = (x, y) => { if (!still) up.push({ x, y: floor - 10, to: y, c: FW[col++ % FW.length] }); }, pop = r => { const n = 34, k = 1.5 + Math.random() * .9; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .1, v = k * (i % 3 ? 1 : .55); sp.push({ x: r.x, y: r.to, a: Math.cos(a) * v, b: Math.sin(a) * v, l: 16 + Math.random() * 12, c: r.c[i % 3 ? 0 : 1] }); } if (rung) beep([[240, 0, .06], [130, .03, .16]], .1, 'triangle', .035); };
  const fl = Array.from({ length: Math.min(300, W * 1.5 | 0) }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, v: .35 + Math.random() * 1.1, p: Math.random() * 6, s: i % 5 ? 1 : 2 }));
  const big = canvas(40, 46), bot = canvas(17, 30), at = [[-47, 4], [47, 4], [18, 8]], crew = ['dave', 'chonk', 'ace'].map((k, i) => { /* painted once, each as itself and with a hat */ const was = mem.get('who', 'dave'), c = canvas(76, 76), q = c.getContext('2d'), dir = i ? -1 : 1, z = i === 2 ? .8 : .86; try { mem.set('who', k); const s = Math.max(2, pal.now()), o = pal.shape(s, {}, z), X = Math.round(38 - o.W / 2); pal.paint(q, X, 74, s, dir, { z, bare: true, eye: 'happy' }); Hats.draw(q, X + (dir > 0 ? o.hx : o.W - o.hx), 74 - o.H + o.hy, o.hu, dir, false, 'santa'); } finally { mem.set('who', was); } return { c, x: at[i][0], y: at[i][1] }; });
  const paint = () => {
    const S = ['#0d1238', '#141a4c', '#1c2461', '#273277', '#35448f'], bh = Math.ceil(floor / S.length); S.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * bh, W, bh + 1); g.fillStyle = S[Math.max(0, i - 1)]; if (i) for (let x = 0; x < W; x += 2) { g.fillRect(x, i * bh, 1, 1); g.fillRect(x + 1, i * bh + 1, 1, 1); } });
    for (let i = 0; i < 30; i++) if ((f + i * 7) % 40 > 6) { g.fillStyle = i % 4 ? '#aebcff' : '#fff'; g.fillRect((i * 37 + 9) % W, (i * 53 + 5) % Math.round(floor * .7), 1, 1); }
    for (let x = 0; x < W; x++) { const h = Math.round(12 + Math.sin(x * .07 + 2) * 6 + Math.sin(x * .17) * 2); g.fillStyle = '#5a6fbd'; g.fillRect(x, floor - h, 1, h); g.fillStyle = '#dfe9ff'; g.fillRect(x, floor - h, 1, 2); }
    for (let x = 0; x < W; x++) { const h = Math.round(Math.sin(x * .09) * 2); g.fillStyle = '#fff'; g.fillRect(x, floor + h, 1, H); g.fillStyle = '#c6d9fb'; g.fillRect(x, floor + h + 9, 1, 2); }
    for (const r of up) { r.y -= 6; g.fillStyle = '#fff6c2'; g.fillRect(Math.round(r.x), Math.round(r.y), 1, 4); if (r.y <= r.to) { r.end = 1; pop(r); } } for (let i = up.length; i--;) if (up[i].end) up.splice(i, 1);
    for (const p of sp) { p.x += p.a; p.y += p.b; p.a *= .94; p.b = p.b * .94 + .05; p.l--; g.globalAlpha = Math.min(1, p.l / 9); g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); } g.globalAlpha = 1; for (let i = sp.length; i--;) if (sp[i].l <= 0) sp.splice(i, 1); if (f > 14 && f % 13 === 0) rocket(8 + Math.random() * (W - 16), H * (.06 + Math.random() * .42));
    const q = big.getContext('2d'); q.clearRect(0, 0, 40, 46); drawFir(q, 20, 45, 0, f); g.imageSmoothingEnabled = false; const cx = W >> 1; { const k = H < 215 ? 1.5 : 2.5; g.drawImage(big, Math.round(cx - 20 * k), Math.round(floor - 45 * k), 40 * k, 46 * k); }
    
    const jump = d => still ? 0 : Math.round(Math.abs(Math.sin(f * .2 + d)) * 5), b = bot.getContext('2d'); b.clearRect(0, 0, 17, 30); drawVin(b, 1, 29, 1, { blink: f % 34 < 2, hat: true, happy: true }); g.drawImage(bot, cx - 33, floor - 54 - jump(0), 34, 60);
    /* the whole gang, everybody with a hat */
    crew.forEach((c, i) => { g.fillStyle = '#c6d9fb'; g.fillRect(cx + c.x - 12, floor + c.y, 24, 1); g.drawImage(c.c, cx + c.x - 38, floor + c.y - 74 - jump(i * 1.3 + 1)); });
    for (const [x, y, k] of [[-58, 16, 3], [-36, 18, 2], [-6, 17, 1], [24, 18, 4], [46, 16, 0]]) drawGift(g, cx + x, floor + y, k);
    g.fillStyle = '#fff'; for (const k of fl) { if (!still) { k.y += k.v; k.x += Math.sin(f * .07 + k.p) * .4; if (k.y > H) { k.y = -2; k.x = Math.random() * W; } } g.fillRect(Math.round(k.x), Math.round(k.y), k.s, k.s); }
  };
  (function loop(t) { if (!on) return; requestAnimationFrame(loop); if (t - last < 60) return; last = t; if (still && f) return; f++; paint(); })(performance.now());
  const h = el.querySelector('h2'), p = el.querySelector('p'), txt = 'Merry Christmas, Vinny!'; h.setAttribute('aria-label', txt); p.style.opacity = 0;
  h.innerHTML = txt.split(' ').map(w => `<span aria-hidden="true">${[...w].map(c => `<i>${c}</i>`).join('')}</span>`).join(' ');
  const L = [...h.querySelectorAll('i')], ok = $('xmok'); L.forEach((c, i) => { c.style.animationDelay = still ? '0s' : 300 + i * 75 + 'ms'; }); ok.hidden = true;
  const done = setTimeout(() => { p.style.opacity = 1; }, still ? 0 : 500 + L.length * 75), done2 = setTimeout(() => { ok.hidden = false; }, still ? 0 : 1500 + L.length * 75);
  /* a short bell tune written for this. The phone allows sound only after a touch, so after an update it plays with the first tap */
  const ring = () => { rung = true; beep([[784, 0], [988, .22], [1175, .44], [1047, .66], [880, .88], [988, 1.1], [784, 1.32], [659, 1.54], [784, 1.76], [1175, 1.98], [1568, 2.2, .9], [392, 0, .5], [440, .88, .5], [330, 1.54, .4], [392, 2.2, .9]], .34, 'triangle', .06); }; if (found) ring();
  el.onclick = e => { if (!rung) ring(); if (e.target !== ok) { const r = cv.getBoundingClientRect(); rocket((e.clientX - r.left) / r.width * W, Math.min(floor * .8, (e.clientY - r.top) / r.height * H)); return; } on = false; clearTimeout(done); clearTimeout(done2); el.onclick = null; el.hidden = true; document.body.style.overflow = ''; then?.(); };
}

/* ---------- small chip sounds, made on the spot ---------- */
let ac;
const quiet = () => { try { return localStorage.mute === '1'; } catch { return false; } };
function beep(notes, len = .09, type = 'square', vol = .05) {
  if (quiet()) return;
  try {
    ac ||= new (self.AudioContext || self.webkitAudioContext)(); ac.resume?.(); const t0 = ac.currentTime + .01;
    for (const [hz, at, l] of notes) {
      const o = ac.createOscillator(), v = ac.createGain(), t = t0 + at, e = t + (l || len); o.type = type; o.frequency.value = hz;
      v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0008, e); o.connect(v).connect(ac.destination); o.start(t); o.stop(e + .02);
    }
  } catch {}
}
const ARP = [[330, .0], [392, .08], [494, .16], [659, .24, .22]], WIN = [[392, 0], [494, .09], [587, .18], [784, .27], [587, .36], [784, .45], [988, .54, .4]];

/* ---------- the show when a card is added ---------- */
const level = n => Math.floor(n / 10) + 1;
let endShow = null;
function show3(c, { copies, before, after }) {
  endShow?.(); $('toast').hidden = true;
  return new Promise(done => {
    const p = price(c) || 0, up = level(after) > level(before), tier = p >= 50 ? 2 : p >= 5 ? 1 : 0, still = calm.matches, el = $('pop');
    const word = copies > 1 ? `x${copies} combo!` : tier === 2 ? 'Jackpot!' : tier ? 'Great pull!' : 'New card!', u = pic(c, 1), h = c.hue ?? 265;
    const pal = [`hsl(${h} 90% 62%)`, `hsl(${(h + 40) % 360} 95% 66%)`, '#ffe27a', '#fff', '#3fb8b0'];
    el.innerHTML = `<canvas></canvas><div class="stage"><div class="word">${word}</div><div class="spin"><div class="face${u ? '' : ' txt'}">${u ? `<img src="${u}" alt="">` : esc(c.name)}<i></i></div><div class="back"></div></div><div class="nm3">${esc(c.name)}</div><div class="pr3">${price(c) == null ? 'No price yet' : '$0.00'}</div><div class="lv"><span>Level <b>${level(before)}</b></span><span class="xp">${'<i></i>'.repeat(10)}</span></div></div>`;
    el.style.setProperty('--c1', `hsl(${h} 62% 24%)`); el.className = still ? 'still' : ''; el.hidden = false;
    const cells = el.querySelectorAll('.xp i'); cells.forEach((x, i) => x.classList.toggle('on', i < before % 10));
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), W = cv.width = Math.ceil(innerWidth / 5), H = cv.height = Math.ceil(el.clientHeight / 5), cx = W / 2, cy = H * .43, LAND = still ? 0 : 820, END = still ? 1900 : tier === 2 || up ? 4000 : 2900;
    let bits = [], landed = false, paid = false, over = false, lt = 0; const t0 = performance.now();
    const burst = (n, sp) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (.35 + Math.random()); bits.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 12, s: 1 + (Math.random() * 2.4 | 0), c: pal[i % pal.length], l: 1.1 + Math.random() * .7 }); } };
    const close = () => { if (over) return; over = true; endShow = null; el.onclick = null; el.classList.add('out'); setTimeout(() => { if (!endShow) { el.hidden = true; el.innerHTML = ''; } done(); }, still ? 0 : 180); };
    endShow = close; el.onclick = () => { if (performance.now() - t0 > 350) close(); };
    beep([[180, 0, .1], [240, .16, .1], [320, .32, .1], [430, .48, .1], [570, .62, .1]], .1, 'triangle', .07);
    (function frame(now) {
      if (over) return; const t = now - t0, dt = Math.min(.05, (now - lt) / 1000 || 0); lt = now;
      if (t >= LAND && !landed) { landed = true; el.classList.add('landed'); if (!still) { burst(tier === 2 ? 130 : tier ? 90 : 55, tier === 2 ? 75 : 58); } beep(tier === 2 || up ? WIN : ARP); beep([[70, 0, .25]], .25, 'sawtooth', .06); navigator.vibrate?.(30); }
      if (landed) {
        const k = Math.min(1, (t - LAND) / (still ? 1 : 800)); if (price(c) != null) el.querySelector('.pr3').textContent = money(p * (1 - (1 - k) ** 3));
        if (t > LAND + 450 && !paid) { paid = true; cells.forEach((x, i) => x.classList.toggle('on', up || i < after % 10)); if (up) setTimeout(() => { if (over) return; const l = el.querySelector('.lv'); l.classList.add('up'); l.firstElementChild.innerHTML = `Level up! <b>${level(after)}</b>`; beep(WIN, .09, 'square', .04); }, still ? 0 : 500); }
        if (!still && tier === 2 && Math.random() < .5) bits.push({ x: Math.random() * W, y: -3, vx: 0, vy: 26 + Math.random() * 20, s: 3, c: Math.random() < .5 ? '#ffe27a' : '#ffbd3d', l: 4 });
      }
      g.clearRect(0, 0, W, H);
      const n = 14, turn = still ? 0 : Math.floor(t / 70) * .035; g.fillStyle = `hsl(${h} 66% ${landed ? 36 : 29}%)`;
      for (let i = 0; i < n; i += 1) { const a = i / n * 6.283 + turn, b = a + 3.1416 / n, R = W + H; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(b) * R, cy + Math.sin(b) * R); g.fill(); }
      bits = bits.filter(b => (b.l -= dt) > 0 && b.y < H + 4);
      for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.vx) { b.vy += 70 * dt; b.vx *= .985; } g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s); }
      if (t > END) return close(); requestAnimationFrame(frame);
    })(t0);
  });
}

/* ---------- the name at the top belongs to the player ---------- */
const TITLE = 'Vinnys Pokemons';
function setTitle(name) {
  const w = name.split(/\s+/).filter(Boolean); let lines = [name], best = name.length;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(a.length, b.length); if (m < best) { best = m; lines = [a, b]; } }
  const t = $('ttl'); t.replaceChildren(...lines.flatMap((x, i) => i ? [document.createElement('br'), x] : [x]));
  t.style.fontSize = `min(64px, 12.6vw, ${(100 / (best * .62)).toFixed(1)}vw)`; t.setAttribute('aria-label', name + ', tap to change the name'); document.title = name;
  document.querySelector('meta[name=apple-mobile-web-app-title]').content = name;
}
const savedTitle = () => { try { return localStorage.title || TITLE; } catch { return TITLE; } };
setTitle(savedTitle());
$('ttl').onclick = () => {
  relink = null; shot = null;
  $('slip').innerHTML = '<h2>Name your collection</h2><p>It shows at the top of the app.</p><form class="sf" id="nf"><input id="nn" maxlength="24" aria-label="Name of your collection" autocomplete="off" autocapitalize="words"><button class="btn or">Save</button></form><div class="stack"><button class="btn wh" id="nx">Cancel</button></div>';
  $('sheet').hidden = false; $('nn').value = savedTitle(); $('nn').focus(); $('nn').select(); $('nx').onclick = closeSlip;
  $('nf').onsubmit = e => {
    e.preventDefault(); const v = $('nn').value.replace(/\s+/g, ' ').trim() || TITLE;
    try { localStorage.title = v; } catch {} setTitle(v); closeSlip(); beep(ARP); $('ttl').classList.remove('pop'); void $('ttl').offsetWidth; $('ttl').classList.add('pop');
  };
};
/* the big Christmas message comes once, as soon as nothing else is open. In January it is too late for it */
function xmasOnce(then) {
  if (!SEASON || mem.get('xmas26', 0)) { then?.(); return; }
  const go = () => { if (['pop', 'gift', 'xm', 'cam', 'sheet', 'inst', 'view', 'desk'].some(i => !$(i).hidden)) { setTimeout(go, 700); return; } mem.set('xmas26', 1); greet(false, then); }; setTimeout(go, 500);
}
