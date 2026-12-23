'use strict';
/* Pixel scene for the top of the app, plus the show when a card is added. All artwork here is original. */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const BOT = {
  y: '#ffe27a', k: '#1a1033', o: '#ff7a3d', d: '#d9502a', c: '#bff5ec', t: '#3fb8b0', p: '#fff3d6', r: '#e23d5b',
  top: ['.....y......', '.....k......', '.kkkkkkkkkk.', '.koooooooodk', '.kccccccccdk', '.kckccckccdk', '.kccccccccdk', '.koooooooodk', '.kkkkkkkkkk.', '...kttttkppp', '.kkkttttkprp', '...kttttkppp', '...kkkkkkppp'],
  legs: [['...kk..kk...', '..kkk.kkk...'], ['....kkkk....', '...kkkkk....']]
};
const scene = (() => {
  const cv = $('sky'), g = cv.getContext('2d'); let W = 0, H = 0, bg = null, bx = 20, dir = 1, wait = 0, hop = 0, f = 0, last = 0;
  const wave = (x, a, b, s) => Math.sin(x * a + s) * b + Math.sin(x * a * 2.3 + s * 3) * b * .4;
  function base() {
    W = Math.ceil(innerWidth / 3); H = Math.round(cv.clientHeight / 3); if (!W || !H) return;
    cv.width = W; cv.height = H; bg = canvas(W, H); const q = bg.getContext('2d'), P = (c, x, y, w = 1, h = 1) => { q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), w, h); };
    /* evening sky in flat bands, with dithered edges */
    const S = ['#27174f', '#3b1d63', '#6a2770', '#a83a6d', '#e25a5a', '#ff8a4c', '#ffbd59'], floor = H - 11, bh = Math.ceil(floor / S.length);
    S.forEach((c, i) => { P(c, 0, i * bh, W, bh + 1); if (i) for (let x = 0; x < W; x += 2) { P(S[i - 1], x, i * bh); P(S[i - 1], x + 1, i * bh + 1); } });
    const sx = Math.round(W * .74), sy = Math.round(floor * .66), R = 19;
    for (let y = -R; y <= R; y++) { const w = Math.round(Math.sqrt(R * R - y * y)); if (y > 2 && y % 4 === 0) continue; P(y < -6 ? '#fff0b0' : y < 5 ? '#ffe27a' : '#ffd05e', sx - w, sy + y, w * 2); }
    for (let x = 0; x < W; x++) { const h = Math.round(20 + wave(x, .05, 6, 1)); P('#5b2a6e', x, floor - h, 1, h); }
    for (let x = 0; x < W; x++) { const h = Math.round(11 + wave(x, .08, 4, 4)); P('#2c2459', x, floor - h, 1, h); if (h > 11) P('#46367d', x, floor - h); }
    for (let i = 0, x = 4; x < W; x += 9 + (i * 7) % 13, i++) { const t = 7 + (i * 5) % 6; for (let k = 0; k < t; k++) P('#18143c', x - (k >> 1), floor - t + k, (k >> 1) * 2 + 1); }
    P('#18143c', 0, floor - 1, W, 1); P('#3fb8b0', 0, floor, W, 2); P('#2a8a8c', 0, floor + 2, W, 1);
    for (let y = 3; y < 11; y++) for (let x = 0; x < W; x++) P(((x >> 2) + (y >> 2)) % 2 ? '#145566' : '#0f4355', x, floor + y);
  }
  function draw() {
    if (!bg) return; g.drawImage(bg, 0, 0); const floor = H - 11;
    for (let i = 0; i < 16; i++) { const x = (i * 47 + 11) % W, y = (i * 29) % Math.round(floor * .42); if ((f + i * 5) % 24 > 4) { g.fillStyle = i % 3 ? '#c9b6ff' : '#fff'; g.fillRect(x, y, 1, 1); } }
    for (let i = 0; i < 3; i++) { const x = ((i * 61 + f * (.12 + i * .05)) % (W + 40)) - 30, y = 16 + i * 11; g.fillStyle = i ? '#ff9c86' : '#ffd0a8'; for (const [a, b, w] of [[4, 0, 9], [1, 1, 17], [0, 2, 22]]) g.fillRect(Math.round(x + a), y + b, w, 1); }
    const rows = BOT.top.concat(BOT.legs[wait || calm.matches ? 0 : (f >> 1) % 2]), jump = hop ? Math.round(Math.sin(hop / 9 * Math.PI) * 13) : 0, by = floor - rows.length + 1 - jump - (!wait && !hop && f % 4 === 0 ? 1 : 0);
    const blink = f % 34 < 2;
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { let k = r[x]; if (k === '.') continue; if (blink && y === 5 && k === 'k' && x > 1 && x < 8) k = 'c'; g.fillStyle = BOT[k]; g.fillRect(Math.round(bx) + (dir > 0 ? x : r.length - 1 - x), by + y, 1, 1); } });
  }
  function tick(t) {
    requestAnimationFrame(tick);
    if (t - last < 110 || document.hidden || !$('cam').hidden || !$('view').hidden || scrollY > 260) return; last = t; f++;
    if (hop) hop--; if (wait) wait--; else if (!calm.matches) { bx += dir * 1.1; if (bx > W - 16) dir = -1; if (bx < 3) dir = 1; if (f % 90 === 0) wait = 14; }
    if (calm.matches && f > 1 && !hop) return; draw();
  }
  cv.onclick = () => { hop = 9; beep([[523, 0], [784, .07]], .07); };
  addEventListener('resize', () => { if (Math.ceil(innerWidth / 3) !== W) { base(); draw(); } });
  base(); draw(); requestAnimationFrame(tick);
  return { hop: () => { hop = 9; } };
})();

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
