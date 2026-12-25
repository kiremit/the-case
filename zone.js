'use strict';
/* ---------- Zone Out: one tap to fly. A tunnel of light, one gate after the other, and straight back in after a crash ---------- */
const zen = (() => {
  const el = $('zn'), cv = el.querySelector('canvas'), g = cv.getContext('2d'), sc = el.querySelector('.rs'), msg = el.querySelector('.rm'), Z = 3, { rnd, any } = R2; let S = null, pace = 1; const best = () => mem.get('zone', 0);
  /* back, two ring colors, gate: light, middle, dark */
  const LOOK = [['#120a2e', '#2b1a63', '#4a2f9c', '#c9b8ff', '#8a6cf0', '#4a33a0'], ['#08192f', '#0f3a5c', '#1c6488', '#c2ecff', '#3fa4e0', '#1c5a92'], ['#07231f', '#0d4a42', '#1b7a66', '#c8ffe9', '#3fc79c', '#1c7a5e'], ['#2a0c22', '#5c1a48', '#962f6c', '#ffd0e4', '#f0689e', '#a02f64'], ['#2b1208', '#63280f', '#a34a1c', '#ffe0b0', '#ff9a3d', '#b04d18'], ['#1a1206', '#4a360c', '#80601a', '#fff6c2', '#f0bf3c', '#9a6a18']], RAIN = ['#ff5d8f', '#ff9a3d', '#ffe27a', '#6fd66b', '#5dc8ff', '#b05fd0'], TUNE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 784, 659, 587, 523, 440, 392];
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => { const A = hex(a), C = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (C[i] - v) * k)).join()})`; }, B = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); };
  function open() { if (S) return; el.hidden = false; R2.full(1); fresh(); requestAnimationFrame(loop); }
  function fresh() {
    const pics = S?.pics || [], W = cv.width = Math.ceil(el.clientWidth / Z), H = cv.height = Math.ceil(el.clientHeight / Z), s = pal.now(), z = [1, .95, .8, .68, .6][s], o = pal.shape(s, {}, z); g.imageSmoothingEnabled = false;
    S = { W, H, s, z, w: o.W, h: o.H, x: Math.round(W * .3), y: H * .5, v: 0, st: 'ready', t: 0, last: performance.now(), G: [], bits: [], n: 0, pts: 0, made: 0, next: 0, lastY: H * .5, sp: 60, flow: 0, zone: 0, shake: 0, tempo: 1, goal: 1, sk: R2.skill('zone'), hue: 0, pics };
    msg.hidden = false; msg.innerHTML = `<h2>Zone Out</h2><p>Tap to fly. That is all.</p><p class="hi">${best() ? 'Best: ' + best() : 'Fly through the star for more'}</p>`; sc.textContent = '0';
    if (!pics.length) for (const c of cards.filter(c => c.thumb).sort(() => Math.random() - .5).slice(0, 8)) { const i = new Image(); i.onload = () => { try { const k = canvas(19, 26), q = k.getContext('2d'); q.imageSmoothingQuality = 'high'; q.fillStyle = '#fff3d6'; q.fillRect(0, 0, 19, 26); q.drawImage(smaller(toCv(i), 60), 1, 1, 17, 24); pics.push([c, k]); } catch {} }; i.src = pic(c); }
  }
  /* the gates get closer together slowly. In the zone they open up again */
  function gate() {
    /* after every 100 gates it gets 1.5 times faster, but the gaps start wide again */
    const s = S, k = Math.min(1, s.made / 60), kg = Math.min(1, s.made % 100 / 60), low = s.H - 12, gap = Math.min(s.H * .46, 104 - s.sk * 12 - kg * 28 + (s.made >= 100 ? 5 : 0)), mv = s.made > 13 && Math.random() < .2 + k * .3 ? rnd(6, 10 + k * 3) : 0, /* a moving gate is never far away as well */ far = (42 + k * 12) * (mv || s.wasMv ? .5 : 1), y = Math.max(20 + gap / 2, Math.min(low - 20 - gap / 2, s.lastY + rnd(-far, far))); s.lastY = y; s.wasMv = mv; s.made++;
    s.G.push({ x: s.W + 16, y, y0: y, gap, mv, ph: rnd(0, 6), c: s.pics.length && s.made % 6 === 0 ? any(s.pics) : null, no: s.made }); if (s.made % 25 === 0) s.G[s.G.length - 1].watch = 1; s.next = rnd(94, 104) + k * 22; /* faster, but never further than he can fly in time */
  }
  function flap() { const s = S; if (!s) return; if (s.st === 'over') { if (s.t - s.end > .45) { fresh(); start(); } return; } if (s.st === 'ready') start(); s.v = -168; s.flap = .16; beep([[330, 0, .03], [440, .02, .03]], .03, 'triangle', .035); for (let i = 0; i < 6; i++) s.bits.push({ x: s.x + rnd(-8, 6), y: s.y + 2, a: rnd(-50, -10), b: rnd(30, 80), l: rnd(.2, .45), c: i % 2 ? '#fff' : '#ffe27a', n: 2 }); }
  function start() { S.st = 'run'; S.t = 0; msg.hidden = true; S.next = 24; }
  const boom = (x, y, n, C, v = 70) => { for (let i = 0; i < n; i++) S.bits.push({ x, y, a: rnd(-v, v), b: rnd(-v, v), l: rnd(.3, .8), c: C[i % C.length], n: 1 + i % 3 }); }, say = (x, y, t, c) => R2.float(el, x * Z - 30, y * Z - 30, t, c);
  /* every 25 gates there is a watch on a pillar. Just for fun, and he has an opinion about it */
  const WATCH = ['Looks like my watch!', 'Hey, that is my watch!', 'Nice watch. Mine is nicer.', 'Do you want to see my watch?', 'Same watch, different wrist.'], bub = el.querySelector('.znb'); function talk(t) { bub.textContent = t; bub.hidden = false; clearTimeout(talk.t); talk.t = setTimeout(() => { bub.hidden = true; }, 2600); }
  /* 100, 200, 300... */
  function mile() { const s = S; s.goal = 1.5 ** Math.floor(s.n / 100); s.safe = Math.max(s.safe || 0, 1.6 * s.goal); s.pts += 50; R2.banner(el, `${s.n}! Speed x${+s.goal.toFixed(1)}`); fun.flag('zone100'); beep([[523, 0, .08], [659, .09, .08], [784, .18, .08], [1047, .27, .1], [1319, .38, .1], [1568, .49, .4]], .12, 'square', .05); navigator.vibrate?.([30, 40, 30, 40, 80]); for (let i = 0; i < 5; i++) boom(rnd(10, s.W - 10), rnd(s.H * .2, s.H * .7), 22, RAIN, 120); }
  function crash() {
    const s = S; s.shake = 7; navigator.vibrate?.([30, 30, 50]); if (s.zone > 0) { /* the zone catches him once */ s.zone = 0; s.flow = 0; s.safe = 1.3; s.v = -120; boom(s.x, s.y - s.h / 2, 30, RAIN, 110); say(s.x, s.y - s.h - 10, 'Saved!', '#7ff0dd'); beep([[900, 0, .05], [500, .05, .1]], .06, 'square', .05); return; }
    s.st = 'over'; s.end = s.t; s.v = -130; boom(s.x, s.y - s.h / 2, 26, ['#ff5d6c', '#fff', '#ffe27a'], 100); beep([[300, 0, .08], [200, .08, .1], [120, .18, .2]], .12, 'triangle', .07); const n = s.pts, rec = s.n > best(); if (rec) mem.set('zone', s.n); R2.learn('zone', s.n / 40); if (s.n >= 25) fun.flag('zonea'); const xp = pal.train('zone', Math.min(40, s.n / 2)); Hats.check();
    setTimeout(() => { if (S !== s) return; msg.hidden = false; msg.innerHTML = `<h2>${rec ? 'New record!' : any(['Again!', 'One more?', 'So close!', 'Back in!'])}</h2><p class="big">${s.n}</p><p class="hi">${rec ? `${n} points` : `Best: ${best()} gates`}</p>${xp}<p class="sm">Tap to go again</p>`; if (rec && s.n > 4) beep(WIN); }, 350 * pace);
  }
  function step(dt) {
    const s = S, low = s.H - 12; s.t += dt; s.shake *= .86; s.hue += dt * (s.zone > 0 ? 1.6 : .5); s.flap = Math.max(0, (s.flap || 0) - dt);
    if (s.st === 'ready') { s.y = s.H * .56 + Math.sin(s.t * 2.6) * 6; return; } if (s.st === 'over') { s.v += 520 * dt; s.y = Math.min(low, s.y + s.v * dt); return; }
    s.sp = 60 + Math.min(32, s.n * .7) + s.sk * 5;  s.v = Math.min(230, s.v + 520 * dt); s.y += s.v * dt; if (s.y < s.h * .8) { s.y = s.h * .8; s.v = Math.max(0, s.v); } s.zone = Math.max(0, s.zone - dt); s.safe = Math.max(0, (s.safe || 0) - dt); s.next -= s.sp * dt; if (s.next <= 0) gate();
    const bx = s.w * .3, top = s.y - s.h * .74, bot = s.y - 1;
    for (const o of s.G) {
      o.x -= s.sp * dt; o.y = o.y0 + (o.mv ? Math.sin(s.t * 1.7 + o.ph) * o.mv : 0); o.open = (o.open || 0) + ((s.zone > 0 ? 9 : 0) - (o.open || 0)) * Math.min(1, dt * 5); const a = o.y - o.gap / 2 - o.open, b = o.y + o.gap / 2 + o.open;
      if (!s.safe && o.x - 11 < s.x + bx && o.x + 11 > s.x - bx && (top < a || bot > b)) { crash(); if (s.st !== 'run') return; }
      if (!o.done && o.x < s.x) { o.done = 1; s.n++; const mid = (top + bot) / 2, good = Math.abs(mid - o.y) < 11, two = s.zone > 0 ? 2 : 1; s.pts += (good ? 3 : 1) * two; if (o.watch) talk(s.n === 25 ? 'Looks like my watch!' : any(WATCH)); if (s.n % 100 === 0) mile(); if (s.zone <= 0) s.flow += good ? 2 : 1; beep([[TUNE[s.n % TUNE.length] * (s.zone > 0 ? 2 : 1), 0, good ? .14 : .07]], .1, 'triangle', .055); if (good) { s.row = (s.row || 0) + 1; say(o.x, o.y - 16, s.row > 1 ? `Perfect x${s.row}` : 'Perfect', '#ffe27a'); boom(o.x, o.y, 12, ['#ffe27a', '#fff']); } else s.row = 0;
        if (o.c) { const m = Math.max(3, Math.min(30, Math.round((price(o.c[0]) || 0) / 2))); s.pts += m; say(s.x, s.y - s.h - 14, `${o.c[0].name} +${m}`, '#fff'); boom(o.x, o.y, 16, TINT[o.c[0].type] || ['#fff', '#7ff0dd'], 90); o.c = null; }
        if (s.flow >= 14 && s.zone <= 0) { s.zone = 9; s.flow = 0; R2.banner(el, 'In the zone'); beep(ARP, .16, 'triangle', .07); } sc.textContent = s.n; }
    }
    s.G = s.G.filter(o => o.x > -20); if (s.y >= low) { if (s.safe || s.zone > 0) { s.y = low; if (s.zone > 0) crash(); s.v = -150; } else { s.y = low; crash(); } }
  }
  function pillar(x, y0, y1, up, C, W = 22) {
    if (y1 <= y0) return; const l = x - W / 2; B('#1a1033', l - 1, y0, W + 2, y1 - y0); for (const [a, w, c] of [[0, 3, C[3]], [3, 8, C[4]], [11, 7, C[4]], [15, 7, C[5]]]) B(c, l + a, y0, w, y1 - y0); for (let y = up ? y1 - 24 : y0 + 18; up ? y > y0 - 8 : y < y1; y += up ? -14 : 14) { if (y < y0 || y > y1 - 2) continue; B(C[5], l + 3, y, 12, 2); B(C[3], l + 3, y + 2, 9, 1); }
    /* the end is a crystal cap with a light in it */ const c = up ? y1 - 10 : y0; B('#1a1033', l - 4, c - 1, W + 8, 12); B(C[4], l - 3, c, W + 6, 10); B(C[3], l - 3, c, W + 6, 3); B(C[5], l - 3, c + 8, W + 6, 2); B('#fff', l + 1, c + 4, W - 2, 2);
  }
  /* strapped around the pillar, and it shows the real time */
  function watch(o) {
    const { H } = S, a = o.y - o.gap / 2 - (o.open || 0), b = o.y + o.gap / 2 + (o.open || 0), y = Math.round(H - 10 - b > 46 ? b + 27 : a - 27), x = Math.round(o.x), d = new Date(), D = (c, r) => { g.fillStyle = c; for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt((r + .4) ** 2 - j * j)); g.fillRect(x - w, y + j, w * 2 + 1, 1); } }; B('#1a1033', x - 14, y - 6, 29, 13); B('#8a4f2a', x - 13, y - 5, 27, 11); B('#c98f58', x - 13, y - 5, 27, 2); for (const q of [-11, 11]) B('#ffe0b0', x + q, y, 1, 1);
    D('#1a1033', 11); D('#d98f2a', 10); D('#ffe27a', 9); D('#1a1033', 7); D('#fff', 6); B('#d98f2a', x + 11, y - 1, 3, 3); for (const [q, r] of [[0, -5], [5, 0], [0, 5], [-5, 0]]) B('#8d7fd0', x + q, y + r, 1, 1); const hand = (u, n, c) => { for (let i = 0; i <= n; i++) B(c, x + Math.round(Math.sin(u * 6.283) * i), y - Math.round(Math.cos(u * 6.283) * i), 1, 1); }; hand((d.getHours() % 12 + d.getMinutes() / 60) / 12, 3, '#1a1033'); hand(d.getMinutes() / 60, 5, '#1a1033'); hand(d.getSeconds() / 60, 5, '#e23d5b'); if (Math.floor(S.t * 10) % 20 < 3) { B('#fff', x - 7, y - 8, 3, 1); B('#fff', x - 6, y - 9, 1, 3); }
  }
  function paint() {
    const s = S, { W, H } = s, k0 = s.n / 10, i = Math.floor(k0) % LOOK.length, j = (i + 1) % LOOK.length, m = Math.max(0, (k0 % 1 - .7) / .3), C = LOOK[i].map((c, q) => m ? mix(c, LOOK[j][q], m) : c), f = Math.floor(s.t * 10), zo = s.zone > 0; g.setTransform(1, 0, 0, 1, 0, 0); B(C[0], 0, 0, W, H);
    const sk = s.shake > .6 && !still.matches ? Math.round(Math.sin(s.t * 70) * s.shake * .5) : 0; g.translate(sk, 0);
    /* the tunnel: rings that come closer, a little slower than the gates. No flashing, only slow colors */
    const cx = W * .62 + Math.sin(s.hue * .7) * 9, cy = H * .5 + Math.cos(s.hue * .5) * 14, N = 11, run = still.matches ? 0 : s.hue * .55; for (let q = 0; q < N; q++) { const u = ((q + run) % N) / N, r = u * u * 1.25 + .02, w = W * r * 1.5, h = H * r, n = (q + N - Math.floor(run) % N) % N; g.globalAlpha = Math.min(1, u * 2.2) * (zo ? .62 : .85); g.strokeStyle = zo ? RAIN[((q % RAIN.length) + RAIN.length) % RAIN.length] : q % 2 ? C[1] : C[2]; g.lineWidth = 1 + Math.round(u * 7); g.strokeRect(Math.round(cx - w / 2), Math.round(cy - h / 2), Math.round(w), Math.round(h)); } g.globalAlpha = 1;
    for (let q = 0; q < 26; q++) { const u = (q * .137 + run * .16) % 1, a = q * 2.399, r = u * u * H * .8; B(q % 5 ? '#ffffff88' : '#ffe27a', cx + Math.cos(a) * r * .7, cy + Math.sin(a) * r, 1 + u * 2, 1 + u * 2); }
    for (const o of s.G) { const a = o.y - o.gap / 2 - (o.open || 0), b = o.y + o.gap / 2 + (o.open || 0); pillar(o.x, 0, a, 1, C); pillar(o.x, b, H - 10, 0, C); if (!o.done) { if (o.c) { B('#1a1033', o.x - 11, o.y - 15 + Math.sin(s.t * 4) * 2, 22, 30); g.drawImage(o.c[1], Math.round(o.x - 10), Math.round(o.y - 13 + Math.sin(s.t * 4) * 2)); } else { const r = f % 8 < 4 ? 4 : 3; B('#ffe27a', o.x - 1, o.y - r, 2, r * 2); B('#ffe27a', o.x - r, o.y - 1, r * 2, 2); B('#fff', o.x - 1, o.y - 1, 2, 2); } } }
    for (const o of s.G) if (o.watch) watch(o, C);
    B('#1a1033', 0, H - 11, W, 11); for (let x = -((s.t * (s.st === 'run' ? s.sp : 0)) % 12); x < W; x += 12) { B(C[4], x, H - 10, 11, 3); B(C[5], x, H - 7, 11, 7); }
    /* he stands on a flying card */
    const over = s.st === 'over', x = Math.round(s.x), y = Math.round(s.y), tilt = over ? 0 : s.v < -40 ? -1 : s.v > 90 ? 1 : 0; if (!over && !still.matches) for (let q = 1; q < 5; q++) { g.globalAlpha = .4 - q * .08; B(zo ? RAIN[(q + f) % 6] : C[3], x - s.w * .5 - q * 7, y - 1 - tilt * -q, 6, 3); } g.globalAlpha = 1;
    if (!(s.safe && f % 2)) { if (over) { g.save(); g.translate(x, y - s.h / 2); g.rotate(Math.PI); pal.paint(g, -s.w / 2, s.h / 2, s.s, 1, { z: s.z, eye: 'wide', mouth: s.s ? .8 : 0 }); g.restore(); } else { const w = Math.round(s.w * .8); for (const [d, c, h] of [[1, '#1a1033', 6], [0, '#fff3d6', 4], [-2, TINT[pal.type()]?.[0] || '#3f8fe0', 4]]) { const q = w / 2 + d; for (let n = 0; n < 4; n++) B(c, x - q + n * q / 2, y - 2 + (d === 1 ? -1 : 0) + tilt * (n - 1.5) * 1.4 + (d === -2 ? 1 : 0), q / 2 + 1, d === -2 ? 2 : h); } pal.paint(g, x - s.w / 2, y - 1, s.s, 1, { z: s.z, eye: zo ? 'happy' : f % 34 < 2 ? 'shut' : 'cool', mouth: s.s && s.flap ? .5 : 0, sway: f % 3 - 1, duck: s.v > 120 ? 2 : 0 }); } }
    for (const q of s.bits) B(q.c, q.x, q.y, q.n, q.n); g.setTransform(1, 0, 0, 1, 0, 0);
    /* how close he is to the zone */
    if (s.st === 'run') { const w = 52, y = s.hud, k = zo ? s.zone / 9 : Math.min(1, s.flow / 14); B('#1a1033', 6, y, w + 2, 7); B(zo ? RAIN[f % 6] : '#7ff0dd', 7, y + 1, w * k, 5); }
  }
  function loop(t) { if (!S) return; requestAnimationFrame(loop); const s = S, real = Math.min(.034, (t - s.last) / 1000) / pace; s.last = t; s.tempo += Math.max(-real, Math.min(real * .4, (s.st === 'over' ? 1 : s.goal) - s.tempo)); const dt = real * s.tempo; if (dt <= 0 || document.hidden || R2.paused) return; s.hud ??= Math.round((sc.offsetTop + sc.offsetHeight) / Z) + 2; for (let i = 0, n = Math.ceil(dt / .02); i < n; i++) { step(dt / n); if (S !== s) return; } for (const q of s.bits) { q.x += q.a * dt; q.y += q.b * dt; q.b += 130 * dt; q.l -= dt; } s.bits = s.bits.filter(q => q.l > 0); paint(); }
  function close() { S = null; el.hidden = true; bub.hidden = true; el.querySelectorAll('.popn,.bnr').forEach(n => n.remove()); R2.full(0); }
  el.addEventListener('pointerdown', e => { if (!S || e.target.closest('button')) return; e.preventDefault(); flap(); }); el.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { if (S && !e.repeat && (e.key === ' ' || e.key === 'ArrowUp')) { e.preventDefault(); flap(); } }); $('znx').onclick = () => { close(); desk.open(); }; addEventListener('resize', () => { if (S && Math.abs(S.W * Z - el.clientWidth) > 6) close(); });
  return { open, close, flap, get s() { return S; }, LOOK, set pace(v) { pace = v; } };
})();
