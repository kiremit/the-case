'use strict';
/* ---------- Who's That?: his own cards on an old TV. Blurry first, then clearer. The faster he knows it, the more points ---------- */
const whos = (() => {
  const el = $('wh'), bg = el.querySelector('.whb'), g = bg.getContext('2d'), art = el.querySelector('.wha'), a = art.getContext('2d'), box = el.querySelector('.who4'), line = el.querySelector('.whl'), end = el.querySelector('.gw'), { any, rnd } = R2, AW = 320, AH = 180; let S = null, raf = 0, pace = 1;
  const best = () => mem.get('whot', 0), mix = L => { L = [...L]; for (let i = L.length; i--;) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; }, plain = n => String(n).toLowerCase().replace(/[^a-z0-9]/g, '');
  /* cards with a picture. Trainers and energy only when there is not enough else */
  function pool() { const one = L => { const m = new Map(); for (const c of L) { const k = plain(c.name); m.has(k) ? m.get(k).push(c) : m.set(k, [c]); } return [...m.values()]; }, L = cards.filter(c => c.thumb && c.name), p = one(L.filter(c => !['Trainer', 'Energy'].includes(c.type))); return p.length > 3 ? p : one(L); }
  const lock = () => pool().length < 4;
  function open() { if (S || lock()) return; el.hidden = false; R2.full(1); art.width = AW; art.height = AH; fresh(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
  function fresh() {
    const s = S = { pts: 0, run: 0, top: 0, hp: 3, no: 0, seen: [], st: 'wait', P: pool(), names: S?.names || [], last: performance.now(), t: 0, T: 8, f: 0, mood: '', sk: R2.skill('who') }; end.hidden = true; room(); hud(); line.textContent = 'Who\'s that?'; if (!s.names.length) catalog().then(C => { if (S === s) s.names = [...new Set(C.all.map(c => c.name))].filter(n => /^[A-Z][a-z\u00e9]{3,12}$/.test(n)); /* one word: that keeps trainers and items out */ }).catch(() => {}); setTimeout(() => { if (S === s) round(); }, 350 * pace);
  }
  const hud = () => { el.querySelector('.whp').textContent = S.pts; el.querySelector('.whh').innerHTML = [1, 2, 3].map(i => `<i class="${i <= S.hp ? 'on' : ''}"></i>`).join(''); };
  const times = () => 1 + Math.min(4, Math.floor(S.run / 3));
  function round() {
    const s = S, far = Math.min(s.P.length - 1, 6), L = s.P.filter(q => !s.seen.includes(plain(q[0].name))), q = any(L.length ? L : s.P), c = any(q), me = plain(c.name); s.seen = [me, ...s.seen].slice(0, Math.min(far, s.P.length - 2)); s.c = c; s.no++; s.st = 'load'; s.t = 0; s.im = null; s.pick = null; s.T = Math.max(4.2, 8.6 - s.no * .2) * (1.12 - s.sk * .24);
    s.kind = s.no < 3 ? 'pixel' : any(['pixel', 'pixel', 'zoom', 'tiles', 'color'].filter(k => k !== s.kind || k === 'pixel')); s.order = mix(Array.from({ length: 40 }, (_, i) => i)); s.at = [rnd(.25, .75), rnd(.25, .75)];
    /* wrong names: first his own cards of the same type, then others he owns, then any from the card list */
    const own = mix(s.P.map(x => x[0])).filter(x => plain(x.name) !== me), near = own.filter(x => x.type === c.type), W = [], add = n => { const k = plain(n); if (W.length < 3 && k !== me && !k.includes(me) && !me.includes(k) && !W.some(x => plain(x) === k)) W.push(n); }; near.slice(0, 2).forEach(x => add(x.name)); if (s.names.length) { add(any(s.names)); add(any(s.names)); } own.forEach(x => add(x.name)); own.forEach(x => { if (W.length < 3 && !W.includes(x.name)) W.push(x.name); });
    const N = mix([c.name, ...W]); s.right = N.indexOf(c.name); box.innerHTML = N.map((n, i) => `<button data-i="${i}">${esc(n)}</button>`).join(''); line.textContent = { pixel: 'Who\'s that?', zoom: 'Very close... who is it?', tiles: 'Piece by piece...', color: 'Strange colors! Who is it?' }[s.kind]; a.fillStyle = '#1a1033'; a.fillRect(0, 0, AW, AH);
    const i = new Image(); i.onload = () => { if (S !== s || s.c !== c) return; const k = canvas(AW, AH), x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; const w = i.naturalWidth, h = i.naturalHeight, sw = w * .82, sh = Math.min(h * .4, sw * 9 / 16); x.drawImage(i, w * .09, h * .13, sw, sh, 0, 0, AW, AH); s.im = k; s.st = 'ask'; s.t = 0; }; i.onerror = () => { if (S === s && s.c === c) { s.P = s.P.filter(z => z !== q); if (s.P.length > 3) round(); else close(); } }; i.src = pic(c, 1) || pic(c);
  }
  /* how much of the picture can be seen: p from 0 to 1 */
  const tiny = canvas(64, 36), tg = tiny.getContext('2d', { willReadFrequently: false });
  function show(p) {
    const s = S; if (!s.im) return; a.setTransform(1, 0, 0, 1, 0, 0); if (p >= 1) { a.imageSmoothingEnabled = true; a.drawImage(s.im, 0, 0); return; }
    if (s.kind === 'zoom') { const k = .1 + p * p * .75, w = AW * k, h = AH * k, x = (AW - w) * s.at[0], y = (AH - h) * s.at[1]; a.imageSmoothingEnabled = false; a.drawImage(s.im, x, y, w, h, 0, 0, AW, AH); return; }
    if (s.kind === 'tiles') { a.drawImage(s.im, 0, 0); const n = Math.floor(2 + p * 34); s.order.forEach((q, i) => { if (i < n) return; const x = q % 8 * 40, y = (q / 8 | 0) * 36; a.fillStyle = (q + (q / 8 | 0)) % 2 ? '#3b2a74' : '#4a3790'; a.fillRect(x, y, 40, 36); a.fillStyle = '#ffffff22'; a.fillRect(x + 17, y + 15, 6, 6); }); return; }
    const n = [6, 8, 11, 15, 21, 30, 44, 64][Math.min(7, Math.floor((s.kind === 'color' ? .35 + p * .65 : p) * 7.5))], m = Math.round(n * 9 / 16); tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high'; tg.clearRect(0, 0, 64, 36); tg.drawImage(s.im, 0, 0, n, m); a.imageSmoothingEnabled = false; a.drawImage(tiny, 0, 0, n, m, 0, 0, AW, AH); if (s.kind === 'color') { a.globalCompositeOperation = 'difference'; a.fillStyle = '#fff'; a.fillRect(0, 0, AW, AH); a.globalCompositeOperation = 'source-over'; }
  }
  function answer(i) {
    const s = S; if (!s || s.st !== 'ask') return; const ok = i === s.right, p = Math.min(1, s.t / s.T), b = box.children; s.st = 'done'; s.pick = ok; s.d0 = performance.now(); show(1); for (const x of b) x.disabled = true; b[s.right]?.classList.add('yes'); if (!ok && i >= 0) b[i]?.classList.add('nope');
    if (ok) { s.run++; s.top = Math.max(s.top, s.run); const n = (10 + Math.round((1 - p) * 40)) * times(); s.pts += n; s.mood = 'joy'; const r = b[i].getBoundingClientRect(); R2.float(el, r.left + r.width / 2 - 30, r.top - 26, '+' + n, '#ffe27a'); line.textContent = p < .25 ? any(['Wow, already?', 'That was fast!', 'Did you peek?']) : s.run % 3 === 0 ? `${s.run} in a row! Points x${times()}` : any(['Yes!', 'Right!', 'Of course!', 'Nice!']); beep([[523 + Math.min(12, s.run) * 40, 0, .06], [784 + Math.min(12, s.run) * 40, .06, .1]], .08, 'triangle', .07); if (s.run > mem.get('whos', 0)) mem.set('whos', s.run); if (s.run === 5) fun.flag('whoa'); }
    else { s.hp--; s.run = 0; s.mood = 'sad'; line.textContent = i < 0 ? `Too slow! It was ${s.c.name}.` : `No! It was ${s.c.name}.`; beep([[240, 0, .08], [170, .08, .14]], .1, 'sawtooth', .05); navigator.vibrate?.([30, 30, 40]); } hud(); s.wait = setTimeout(next, (ok ? 1000 : 1900) * pace);
  }
  function next() { const s = S; if (!s || s.st !== 'done') return; clearTimeout(s.wait); s.mood = ''; if (s.hp <= 0) return over(); round(); }
  function over() {
    const s = S; s.st = 'over'; const rec = s.pts > best(); if (rec) mem.set('whot', s.pts); R2.learn('who', s.no / 22); const xp = pal.train('who', 4 + s.no); Hats.check(); beep(rec ? WIN : [[392, 0, .1], [330, .1, .1], [262, .2, .2]]); end.innerHTML = `<h2>${rec ? 'New record!' : any(['Good eyes!', 'Not bad!', 'One more?'])}</h2><p class="big sm2">${s.pts}</p><p>${rec ? '' : `Best: ${best()}. `}${s.top} in a row</p>${xp}<button class="btn or" id="wha2">Again</button>`; end.hidden = false; $('wha2').onclick = fresh;
  }
  /* the room with the TV, once. Pet, antenna light and clock are painted over it */
  let back = null, D = null;
  function room() {
    const W = bg.width = Math.ceil(bg.clientWidth / 3), H = bg.height = Math.ceil(bg.clientHeight / 3), k = back = canvas(W, H), x = k.getContext('2d'), B = (c, X, Y, w, h) => { x.fillStyle = c; x.fillRect(Math.round(X), Math.round(Y), Math.ceil(w), Math.ceil(h)); }, fl = H - 20, tw = Math.min(W - 18, Math.floor((fl - 34) * 16 / 9)), th = Math.round(tw * 9 / 16), tx = Math.round((W - tw) / 2), ty = Math.max(17, Math.round((fl - 9 - th) * .5));
    B('#2b1a56', 0, 0, W, H); for (let i = 0; i < W; i += 14) B('#33205f', i, 0, 7, H); for (let y = 6; y < fl; y += 16) for (let i = 3; i < W; i += 28) B('#4a3282', i + (y >> 4) % 2 * 14, y, 3, 3); B('#1a1033', 0, fl - 4, W, 2); B('#8a4f2a', 0, fl, W, H); for (let i = 0; i < 4; i++) B('#a4662a', 0, fl + 1 + i * 5, W, 2);
    for (const d of [-1, 1]) for (let i = 0; i < 13; i++) B('#d5e0ea', W / 2 + d * (3 + i), ty - 7 - i * .75, 2, 2); B('#1a1033', tx - 7, ty - 7, tw + 14, th + 17); B('#c9743f', tx - 6, ty - 6, tw + 12, th + 15); B('#f0a566', tx - 6, ty - 6, tw + 12, 2); B('#7a3f22', tx - 6, ty + th + 6, tw + 12, 3); B('#1a1033', tx - 2, ty - 2, tw + 4, th + 4); for (const d of [tx + 4, tx + tw - 10]) B('#1a1033', d, ty + th + 10, 6, Math.max(2, fl - ty - th - 9)); B('#1a1033', tx, ty + th + 3, tw, 4);
    D = { W, H, tx, ty, tw, th, fl }; Object.assign(art.style, { left: tx * 3 + 'px', top: ty * 3 + 'px', width: tw * 3 + 'px', height: th * 3 + 'px' });
  }
  function loop(t) {
    if (!S) return; raf = requestAnimationFrame(loop); const s = S, dt = Math.min(.05, (t - s.last) / 1000) / pace; s.last = t; if (document.hidden || R2.paused || !D) return; s.f += dt * 10; if (s.st === 'ask') { s.t += dt; const p = s.t / s.T; if (p >= 1) answer(-1); else { const q = s.kind === 'tiles' ? Math.floor(p * 34) : s.kind === 'zoom' ? Math.floor(p * 90) : Math.floor(p * 7.5); if (q !== s.q || s.qc !== s.c) { s.q = q; s.qc = s.c; show(p * .96); } } }
    const f = Math.floor(s.f), { tx, ty, tw, th, fl, W } = D, B = (c, X, Y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(X), Math.round(Y), Math.ceil(w), Math.ceil(h)); }; g.drawImage(back, 0, 0); const k = s.st === 'ask' ? 1 - s.t / s.T : s.st === 'done' || s.st === 'over' ? 0 : 1; B(k > .5 ? '#6fd66b' : k > .22 ? '#ffcf3d' : '#ff5d6c', tx + 1, ty + th + 4, (tw - 2) * k, 2); B(s.st === 'ask' && f % 6 < 3 ? '#ff5d6c' : '#ffe27a', W / 2 - 2, ty - 11, 5, 5);
    const n = pal.now(), z = [1, .8, .7, .62, .56][n], o = pal.shape(n, {}, z), j = s.mood === 'joy' && !still.matches ? Math.abs(Math.sin(s.f * .6)) * 8 : 0; pal.paint(g, W - o.W - 6, D.H - 5 - j, n, -1, { z, eye: s.mood === 'joy' ? 'happy' : s.mood === 'sad' ? 'sad' : f % 34 < 2 ? 'shut' : 'cool', mouth: n && s.mood === 'joy' ? .6 : 0, sway: (f >> 1) % 3 - 1 });
  }
  function close() { if (S) clearTimeout(S.wait); S = null; el.hidden = true; box.innerHTML = ''; el.querySelectorAll('.popn').forEach(n => n.remove()); R2.full(0); }
  /* on touch, not on release: speed counts here. Tapping the TV skips the waiting */
  box.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b && !b.disabled) answer(+b.dataset.i); }); box.addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0) answer(+b.dataset.i); }); el.querySelector('.whs').addEventListener('pointerdown', () => { if (S?.st === 'done' && performance.now() - S.d0 > 300) next(); });
  $('whx').onclick = () => { close(); desk.open(); }; addEventListener('resize', () => { if (S && D && Math.abs(D.W * 3 - el.clientWidth) > 6) close(); });
  return { open, close, lock, answer, get s() { return S; }, set pace(v) { pace = v; } };
})();
