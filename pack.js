'use strict';
/* open a pack with his own cards: choose, tear, flip, best one last. Nothing is added or removed */
const pack = (() => {
  const el = $('pk'), back = el.querySelector('.kb'), front = el.querySelector('.kf'), lay = el.querySelector('.kc'), h2 = el.querySelector('.kl h2'), sub = el.querySelector('.kl p'), low = el.querySelector('.kd'), wk = el.querySelector('.walker'), K = '#1a1033', CREAM = '#fff3d6', COL = [['#e23d5b', '#ff8197', '#97203f'], ['#1f9e96', '#7ff0dd', '#12605f'], ['#e98a1f', '#ffd36b', '#a04f12'], ['#3f6fe0', '#9bc2ff', '#25409c'], ['#8a4fd0', '#d3a8ff', '#53308a'], ['#4a9e4f', '#b5e07f', '#2b6a42']];
  let S = null, seen = [];
  const rnd = a => a[Math.random() * a.length | 0], mix = a => { a = [...a]; for (let i = a.length; i--;) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }, val = c => price(c) || 0;
  /* five different cards, one of them from the better part of the collection */
  function deal() {
    const good = [...cards].sort((a, b) => val(b) - val(a)).slice(0, Math.max(1, Math.ceil(cards.length / 5))), freshOnes = L => { const f = L.filter(c => !seen.includes(c.id)); return f.length ? f : L; }, top = rnd(freshOnes(good)), rest = mix(cards.filter(c => c !== top)).sort((a, b) => seen.includes(a.id) - seen.includes(b.id)).slice(0, 4), L = [top, ...rest].sort((a, b) => val(a) - val(b)); seen = L.map(c => c.id); return L;
  }
  /* the foil pack, 84 by 126 units */
  function wrap(col, n, u) {
    const c = canvas(Math.round(84 * u), Math.round(126 * u)), g = c.getContext('2d'), [b, l, d] = col, R = (f, x, y, w, h) => { g.fillStyle = f; g.fillRect(x, y, w, h); }; g.scale(u, u); R(b, 0, 0, 84, 126);
    for (let y = 11; y < 115; y += 2) for (let x = -4; x < 84; x += 28) R(l + '55', x + (y >> 1) % 56, y, 12, 2); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.fillStyle = i % 2 ? CREAM + '66' : l + '99'; g.beginPath(); g.moveTo(42, 68); g.lineTo(42 + Math.cos(a) * 40, 68 + Math.sin(a) * 40); g.lineTo(42 + Math.cos(a + .39) * 40, 68 + Math.sin(a + .39) * 40); g.fill(); }
    R(K, 14, 48, 56, 44); R(K, 18, 44, 48, 52); R(d, 16, 50, 52, 40); R(d, 20, 46, 44, 48); { const s = pal.now(), o = pal.shape(s, {}, 1), m = canvas(o.W + 2, o.H + 2); pal.paint(m.getContext('2d'), 1, o.H + 1, s, 1, { bare: true, mouth: s ? .7 : 0 }); const k = Math.min(50 / m.width, 44 / m.height); g.imageSmoothingEnabled = false; g.drawImage(m, 42 - m.width * k / 2, 92 - m.height * k, m.width * k, m.height * k); }
    const T = savedTitle().split(' '), L = T.length === 2 ? T : [savedTitle()]; L.forEach((s, i) => { let z = 14; g.font = `700 ${z}px PX,BC`; const w = g.measureText(s).width; if (w > 74) { z *= 74 / w; g.font = `700 ${z}px PX,BC`; } g.textAlign = 'center'; g.fillStyle = K; const y = (L.length > 1 ? 27 : 33) + i * 12; g.fillText(s, 43, y + 1); g.fillStyle = CREAM; g.fillText(s, 42, y); });
    R(K, 20, 100, 44, 11); R('#ffe27a', 21, 101, 42, 9); g.font = '700 10px BC'; g.fillStyle = K; g.fillText(`${n} ${n === 1 ? 'card' : 'cards'}`, 42, 108.6);
    for (const y of [0, 115]) { R(d, 0, y, 84, 11); for (let x = 1; x < 84; x += 4) R(l, x, y, 2, 11); } R('#ffffff66', 4, 11, 3, 104); R('#ffffff33', 9, 11, 1, 104); R('#0003', 79, 11, 5, 104); for (let x = 0; x < 84; x += 6) { g.clearRect(x, 0, 3, 2); g.clearRect(x, 124, 3, 2); } return c;
  }
  const CUTY = 15;
  function drawPack(g, p, o) {
    const u = S.u, w = 84 * u, h = 126 * u, r = p.cv.width / w; g.save(); g.translate(o.x, o.y); g.rotate((o.a || 0) * Math.PI / 180); g.scale(o.s || 1, o.s || 1); g.translate(-w / 2, -h / 2); const t = o.t || 0;
    if (!t) g.drawImage(p.cv, 0, 0, w, h);
    else {
      const y = CUTY * u; g.drawImage(p.cv, 0, y * r, p.cv.width, p.cv.height - y * r, 0, y, w, h - y); g.fillStyle = '#fffbe0'; for (let x = 0; x < 42; x++) { const q = o.d > 0 ? x : 41 - x; if (q / 42 < t) g.fillRect(x * 2 * u, y - (x % 3) * u * .8, 2 * u + .5, u * 2); }
      if (!o.gone) for (let x = 0; x < 42; x++) { const q = o.d > 0 ? x : 41 - x, far = t * 42 - q, dy = far > 0 ? -Math.min(46, Math.pow(far, 1.35) * .3) * u : 0; g.drawImage(p.cv, x * 2 * u * r, 0, 2 * u * r, y * r, x * 2 * u + (far > 0 ? -o.d * far * u * .12 : 0), dy, 2 * u + .6, y); }
    }
    /* light running over the foil */
    const f = (performance.now() / 14 + (o.i || 0) * 90) % 420 - 120; g.globalCompositeOperation = 'source-atop'; g.globalCompositeOperation = 'source-over'; g.save(); g.beginPath(); g.rect(0, (t ? CUTY : 0) * u, w, h - (t ? CUTY : 0) * u); g.clip(); g.fillStyle = '#ffffff40'; g.beginPath(); g.moveTo(f * u, 0); g.lineTo((f + 14) * u, 0); g.lineTo((f - 26) * u, h); g.lineTo((f - 40) * u, h); g.fill(); g.restore(); g.restore();
  }
  const burst = (x, y, n, C, v = 6, up = 0) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = v * (.3 + Math.random()); S.bits.push({ x, y, a: Math.cos(a) * q, b: Math.sin(a) * q - up, c: C[i % C.length], n: 4 * (1 + (Math.random() * 2.4 | 0)), l: 40 + Math.random() * 40 }); } };
  const say = t => { wk.querySelector('b').textContent = t; wk.classList.toggle('on', !!t); }, act = a => { S.go = actor(wk.querySelector('canvas'), pal.now() ? a : 'egg'); };
  const kl = el.querySelector('.kl'), label = (a, b = '') => { h2.textContent = a; sub.textContent = b || '\u00a0'; }, bar = () => el.querySelector('.kt').offsetTop + 44;

  function open() {
    if (S || !cards.length) return; el.hidden = false; document.body.style.overflow = 'hidden'; lay.innerHTML = ''; low.hidden = true; el.style.backgroundColor = '';
    const W = el.clientWidth, H = el.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); for (const c of [back, front]) { c.width = W * dpr; c.height = H * dpr; c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); }
    label('Pick a pack', 'Your own cards are inside'); const n = Math.min(5, cards.length), A0 = bar() + 74, A1 = kl.offsetTop - 14, ch = Math.min(W * .62 / 63 * 88, A1 - A0 - 12), pw = Math.min(W * .62, (A1 - bar() - 20) / 1.5, H * .33), three = Math.min(1, W * .31 / pw); S = { W, H, u: pw / 84, st: 'pick', t: performance.now(), n, bits: [], P: [], K: [], cw: ch / 88 * 63, three, f: 0, last: 0, rays: 0, shake: 0, cy: A0 + (A1 - A0) / 2 + 4, top: bar() }; S.ch = S.cw * 88 / 63;
    S.cy2 = Math.max(S.cy - 20, bar() + pw * .75 + 10); const C = mix(COL).slice(0, 3); S.P = C.map((c, i) => ({ col: c, cv: wrap(c, n, S.u * dpr), x: W / 2 + (i - 1) * W * .315, y: -H * .3, s: three, a: (i - 1) * 5, i })); act('sit'); say(pal.now() ? rnd(['The left one!', 'I smell a holo.', 'Pick for me!']) : ''); beep([[392, 0], [494, .08], [587, .16]], .1, 'triangle', .06); requestAnimationFrame(loop);
    document.fonts.load('700 14px PX').then(() => document.fonts.load('700 10px BC')).then(() => { if (S) for (const p of S.P) p.cv = wrap(p.col, n, S.u * dpr); }).catch(() => {});
  }
  function choose(i) { S.sel = S.P[i]; S.st = 'hold'; S.t = performance.now(); label('Tear it open', 'Swipe across the top'); say(''); act('want'); wk.querySelector('canvas').near = .3; beep([[523, 0], [784, .08]], .1, 'triangle', .07); navigator.vibrate?.(15); }
  function rip() {
    const L = deal(), s = S; s.st = 'rise'; s.t = performance.now(); s.sel.gone = 1; s.L = L; s.at = 0; label('', ''); say(''); const x = s.W / 2, y = s.sel.y - 126 * s.u / 2 + CUTY * s.u; s.strip = { x, y: y - 20 * s.u, a: 0, vx: s.sel.d * 5, vy: -9 }; burst(x, y, 70, ['#fffbe0', '#ffe27a', '#fff', s.sel.col[1]], 9, 3); s.rays = 1; beep([[523, 0], [659, .07], [784, .14], [1047, .21, .3]], .12, 'square', .05); navigator.vibrate?.([20, 30, 50]);
    lay.innerHTML = ''; s.K = L.map((c, i) => { const n = document.createElement('div'), u = pic(c, 1); n.className = 'tc pc'; n.style.width = s.cw + 'px'; n.style.height = s.ch + 'px'; n.style.zIndex = 50 - i; n.innerHTML = `<div style="transform:rotateY(180deg)"><div class="tf${u ? '' : ' txt'}">${u ? `<img src="${u}" alt="">` : esc(c.name)}</div><div class="tk"></div></div>`; n.setAttribute('role', 'button'); n.setAttribute('aria-label', 'Hidden card'); lay.append(n); const k = { n, c, x: s.W / 2, y: s.sel.y + 6 * s.u, a: 0, s: .74, tx: s.W / 2 + i * 3, ty: s.cy - i * 3, ta: 0, ts: 1, up: 0, vx: 0, vy: 0 }; n.style.transform = `translate3d(${k.x - s.cw / 2}px,${k.y - s.ch / 2}px,0) scale(.74)`; return k; });
    setTimeout(() => { if (S === s && s.st === 'rise') { s.st = 'cards'; label('Tap to flip', `Card 1 of ${s.n}`); } }, still.matches ? 50 : 900);
  }
  function flip() {
    const s = S, k = s.K[s.at], last = s.at === s.n - 1; if (!k || k.up || k.busy) return; k.busy = 1; const show = () => {
      if (S !== s) return; k.busy = 0; k.up = 1; k.n.firstChild.style.transform = 'rotateY(0deg)'; const p = price(k.c), h = k.c.hue ?? 265, A = AIR[k.c.type] || AIR.Colorless; k.n.setAttribute('aria-label', k.c.name); el.style.backgroundColor = `hsl(${h} 45% ${last ? 26 : 20}%)`; s.shake = last ? 10 : 0; s.rays = last ? 1 : p >= 20 ? .8 : 0; s.hue = h;
      const rich = p >= 50; label(last && s.n > 1 ? (rich ? 'JACKPOT!' : 'Best of the pack!') : k.c.name, last && s.n > 1 ? `${k.c.name}${p != null ? ', ' + money(p) : ''}` : p != null ? money(p) : k.c.set || ''); burst(s.W / 2, s.cy, last ? 110 : 34, last ? ['#ffe27a', '#fff', ...A.c] : A.c, last ? 13 : 7); if (last) setTimeout(() => { if (S === s) burst(s.W / 2, s.cy, 60, ['#ffe27a', '#fff'], 10); }, 260);
      beep(last ? WIN : [[440 + s.at * 70, 0], [660 + s.at * 70, .07]], last ? .12 : .08, last ? 'square' : 'triangle', .06); navigator.vibrate?.(last ? [30, 40, 80] : 15); if (pal.now()) { const mood = moodOf(k.c), m = mood !== 'rich' && k.c.type === pal.type() ? 'same' : mood; act(MOOD[m][0]); say(rnd(MOOD[m][1])); setTimeout(() => { if (S === s && s.st === 'cards') say(''); }, 2200); }
    }; if (last && s.n > 1 && !still.matches) { label('Last one...', ''); s.drum = performance.now(); beep([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => [110 + i * 9, i * .075, .05]), .05, 'sawtooth', .04); setTimeout(() => { s.drum = 0; show(); }, 950); } else show();
  }
  function next(vx = 0, vy = 0) {
    const s = S, k = s.K[s.at]; if (!k?.up) return; const sl = Math.min(62, (s.W - 24) / s.n); k.tx = s.W / 2 + (s.at - (s.n - 1) / 2) * sl; k.ty = s.top + 40; k.ts = Math.min(.24, 54 / s.cw, 70 / s.ch); k.ta = 0; k.drag = 0; k.a += vx * .02; k.x += vx * .03; k.y += vy * .03; k.away = 1; k.n.style.zIndex = 5; s.at++; s.rays = 0; beep([[700, 0, .04], [520, .04, .04]], .04, 'triangle', .04);
    s.K.slice(s.at).forEach((q, i) => { q.tx = s.W / 2 + i * 3; q.ty = s.cy - i * 3; }); if (s.at >= s.n) return finish(); label(s.at === s.n - 1 ? 'The last one is the best' : 'Tap to flip', `Card ${s.at + 1} of ${s.n}`);
  }
  function finish() {
    const s = S; s.st = 'end'; s.endT = performance.now(); s.rays = .7; const v = s.L.reduce((a, c) => a + val(c), 0); low.hidden = false; label(v ? `${money(v)} in this pack` : 'What a pack!', 'Tap a card to open it'); const best = s.K[s.n - 1], o = s.K.slice(0, -1), a0 = s.top + 8, a1 = kl.offsetTop - 12, z = Math.min(.36, (s.W - 40) / Math.max(4, o.length) / s.cw * .92, (a1 - a0) * .3 / s.ch), sm = o.length ? s.ch * z + 14 : 0, bs = Math.min(1, (a1 - a0 - sm) / s.ch, s.W * .66 / s.cw), y = a0 + (a1 - a0 - sm) / 2; Object.assign(best, { tx: s.W / 2, ty: y, ts: bs, ta: -2 }); best.n.style.zIndex = 40; o.forEach((k, i) => { Object.assign(k, { tx: s.W / 2 + (i - (o.length - 1) / 2) * (s.cw * z + 8), ty: a1 - s.ch * z / 2, ts: z, ta: 0 }); }); act('love'); say(pal.now() ? rnd(['Again! Again!', 'One more?', 'Best pack ever.']) : ''); fun.rip(s.L);
  }
  function loop(t) {
    if (!S) return; requestAnimationFrame(loop); const s = S; if (t - s.last < 14) return; s.last = t; s.f++; const g = back.getContext('2d'), q = front.getContext('2d'), dt = t - s.t; g.clearRect(0, 0, s.W, s.H); q.clearRect(0, 0, s.W, s.H); s.shake *= .88; const jx = s.shake > .4 ? Math.sin(t) * s.shake : 0;
    s.ray = (s.ray || 0) + (s.rays - (s.ray || 0)) * .08; if (s.ray > .02) { g.globalAlpha = s.ray * .55; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + (still.matches ? 0 : t / 4200); g.fillStyle = s.st === 'rise' || s.hue == null ? '#ffe27a' : `hsl(${s.hue} 70% ${i % 2 ? 62 : 48}%)`; g.beginPath(); g.moveTo(s.W / 2, s.cy); g.lineTo(s.W / 2 + Math.cos(a) * 1200, s.cy + Math.sin(a) * 1200); g.lineTo(s.W / 2 + Math.cos(a + .2) * 1200, s.cy + Math.sin(a + .2) * 1200); g.fill(); } g.globalAlpha = 1; }
    for (const p of s.P) {
      const mine = p === s.sel, bob = still.matches ? 0 : Math.sin(t / 420 + p.i * 1.4); if (s.st === 'pick') { const k = Math.min(1, Math.max(0, (dt - p.i * 110) / 520)); p.y = -s.H * .3 + (s.cy2 + s.H * .3) * (1 - (1 - k) ** 3) + bob * 7; drawPack(q, p, { x: p.x, y: p.y, s: p.s, a: p.a + bob * 1.6, i: p.i }); }
      else if (mine) { if (s.st === 'hold') { p.x += (s.W / 2 - p.x) * .16; p.y += (s.cy2 + bob * 5 - p.y) * .16; p.s += (1 - p.s) * .16; p.a += (0 - p.a) * .16; if (s.auto || p.tear >= .62 && !s.pull) { p.tear = Math.min(1, (p.tear || 0) + .045); p.d = p.d || 1; if (s.f % 3 === 0) beep([[900 + Math.random() * 900, 0, .02]], .02, 'sawtooth', .025); } else if (!s.pull && p.tear) p.tear = Math.max(0, p.tear - .05); if (p.tear >= 1) { rip(); } else if (p.tear && s.f % 2) { const x = p.x + (p.d > 0 ? -1 : 1) * (.5 - p.tear) * 84 * s.u; s.bits.push({ x, y: p.y - (63 - CUTY) * s.u, a: (Math.random() - .5) * 4, b: -Math.random() * 4, c: ['#fffbe0', '#ffe27a', p.col[1]][s.f % 3], n: 4, l: 30 }); } }
        if (s.st !== 'hold') { p.v = (p.v || 0) + .55; p.y += p.v; p.a += .35 * (p.d || 1); } if (p.y < s.H * 1.6) drawPack(q, p, { x: p.x + jx, y: p.y, s: p.s, a: p.a + (s.pull ? Math.sin(t / 18) * 1.1 : 0), t: p.tear || 0, d: p.d || 1, gone: p.gone, i: p.i }); }
      else if (p.y < s.H * 1.5) { p.v = (p.v || 0) + .8; p.y += p.v; p.a += (p.x < s.W / 2 ? -1 : 1) * 1.6; drawPack(q, p, { x: p.x, y: p.y, s: p.s, a: p.a, i: p.i }); }
    }
    if (s.strip && s.strip.y < s.H + 200) { const z = s.strip, u = s.u, p = s.sel; z.x += z.vx; z.y += z.vy; z.vy += .45; z.a += .12 * p.d; q.save(); q.translate(z.x, z.y); q.rotate(z.a); q.drawImage(p.cv, 0, 0, p.cv.width, CUTY / 126 * p.cv.height, -42 * u, -CUTY * u / 2, 84 * u, CUTY * u); q.restore(); }
    for (const k of s.K) { if (k.drag) continue; const e = still.matches ? 1 : k.away ? .16 : .12; k.x += (k.tx - k.x) * e; k.y += (k.ty - k.y) * e; k.a += (k.ta - k.a) * e; k.s += (k.ts - k.s) * e; }
    s.K.forEach((k, i) => { const mine = i === s.at && s.st === 'cards', w = s.drum && mine ? Math.sin(t / 16) * Math.min(7, (t - s.drum) / 130) : mine && !k.up && !k.drag && !still.matches ? Math.sin(t / 380) * 1.4 : 0; k.n.style.transform = `translate3d(${(k.x - s.cw / 2 + (mine ? jx : 0)).toFixed(1)}px,${(k.y - s.ch / 2).toFixed(1)}px,0) rotate(${(k.a + w).toFixed(2)}deg) scale(${(k.s * (s.drum && mine ? 1.06 : 1)).toFixed(3)})`; });
    for (let i = s.bits.length; i--;) { const b = s.bits[i]; b.x += b.a; b.y += b.b; b.b += .16; b.a *= .985; if (--b.l < 0 || b.y > s.H) { s.bits.splice(i, 1); continue; } q.fillStyle = b.c; q.fillRect(Math.round(b.x / 4) * 4, Math.round(b.y / 4) * 4, b.n, b.n); } if (s.bits.length > 500) s.bits.splice(0, 100);
    if (s.go && s.f % 5 === 0) s.go();
  }
  /* fingers */
  let D = null; const spot = e => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  el.addEventListener('pointerdown', e => { if (!S || D || e.target.closest('button') || !e.isPrimary) return; const [x, y] = spot(e); D = { id: e.pointerId, x, y, lx: x, ly: y, vx: 0, vy: 0, t: performance.now() }; if (S.st === 'cards') { const k = S.K[S.at]; if (k && !k.busy && Math.abs(x - k.x) < S.cw * .6 && Math.abs(y - k.y) < S.ch * .6) { D.k = k; D.ox = x - k.x; D.oy = y - k.y; } } });
  addEventListener('pointermove', e => { if (!S || !D || e.pointerId !== D.id) return; const [x, y] = spot(e); D.vx = D.vx * .5 + (x - D.lx) * .5; D.vy = D.vy * .5 + (y - D.ly) * .5; D.lx = x; D.ly = y; if (Math.hypot(x - D.x, y - D.y) > 9) D.m = 1; if (!D.m) return;
    if (S.st === 'hold' && !S.auto) { const p = S.sel, dx = x - D.x; if (!S.pull) { S.pull = 1; p.d = dx < 0 ? -1 : 1; } const n = Math.max(0, Math.min(1, dx * p.d / (84 * S.u * .78))); if (n > (p.tear || 0) + .02) beep([[700 + Math.random() * 1100, 0, .02]], .02, 'sawtooth', .025); p.tear = Math.max(p.tear || 0, n); wk.querySelector('canvas').near = .3 + p.tear * .7; if (p.tear >= 1) { S.pull = 0; } }
    if (D.k && D.k.up) { D.k.drag = 1; D.k.x = x - D.ox; D.k.y = y - D.oy; D.k.a = Math.max(-25, Math.min(25, (x - D.x) * .09)); } });
  const lift = e => {
    if (!D || e.pointerId !== D.id) return; const d = D; D = null; if (!S) return; S.pull = 0; if (e.type === 'pointercancel') { if (d.k) d.k.drag = 0; return; } const tap = !d.m;
    if (S.st === 'pick' && tap && performance.now() - S.t > 500) { let b = 0; S.P.forEach((p, i) => { if (Math.abs(p.x - d.x) < Math.abs(S.P[b].x - d.x)) b = i; }); if (Math.abs(d.y - S.cy2) < 84 * S.u * S.three) choose(b); return; }
    if (S.st === 'hold' && tap && performance.now() - S.t > 350) { S.auto = 1; return; }
    if (S.st === 'cards') { const k = S.K[S.at]; if (!k) return; if (!k.up) { flip(); return; } if (tap || Math.hypot(d.lx - d.x, d.ly - d.y) > 70 || Math.hypot(d.vx, d.vy) > 9) next(d.vx * 20, d.vy * 20); else k.drag = 0; return; }
    if (S.st === 'end' && tap && performance.now() - S.endT > 1000) { const k = [...S.K].reverse().find(k => Math.abs(d.x - k.x) < S.cw * k.s / 2 && Math.abs(d.y - k.y) < S.ch * k.s / 2); if (k && cards.includes(k.c)) { const id = k.c.id; close(); $('q').value = ''; draw(); openView(id); } }
  };
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  function close() { S = null; D = null; el.hidden = true; lay.innerHTML = ''; wk.classList.remove('on'); document.body.style.overflow = ''; }
  $('kx').onclick = close; $('kn').onclick = () => { close(); open(); }; $('ks').onclick = () => { if (S?.L) reel.open(S.L[S.n - 1], S.L); }; $('bpk').onclick = open; addEventListener('resize', () => { if (S && Math.abs(S.W - el.clientWidth) > 2) close(); });
  return { open, close, get s() { return S; } };
})();
