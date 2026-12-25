'use strict';
/* Hats he wins with streaks. Drawn from shapes like the pets, so they fit every pet in every size. x = 0 is the middle of the head, y = 0 its top */
const Hats = (() => {
  const memo = new Map(), Y = ['#ffe27a', '#fff6c2', '#c98a24'], RD = ['#e23d5b', '#ff8a9c', '#97203f'], WH = ['#f4efff', '#ffffff', '#b9b0d8'];
  const put3 = (put, c, o = {}) => [c[0], { shade: 1, light: c[1], dark: c[2], ...o }];
  /* id: name, how to win it, [progress, goal], shape */
  const day = () => mem.get('days', {}).n || 0, zn = () => mem.get('zone', 0), fi = () => mem.get('fight', 0);
  const L = {
    santa: { name: 'Santa hat', how: 'Open the app at Christmas', at: () => { const d = new Date(); return [d.getMonth() === 11 && d.getDate() > 23 && d.getDate() < 27 ? 1 : 0, 1]; }, d(P, E) { P([[5.2, 0], [3.8, -5.6], [.4, -9.4], [-4.8, -9.8], [-9, -6.4], [-5.8, -6.6], [-4.8, -4], [-5.2, 0]], RD); E(-9, -5, 2.2, 2.2, WH); P([[-6.2, -1.8], [6.2, -1.8], [6.6, .2], [6.2, 1.6], [-6.2, 1.6], [-6.6, .2]], WH); } },
    party: { name: 'Party hat', how: 'Open the app 3 days in a row', at: () => [day(), 3], d(P, E) { P([[-4.8, .8], [.4, -11], [5, .8]], ['#ff8fbd', '#ffc7de', '#b84a80']); P([[-3.4, -2.6], [-2, -5.4], [3.9, -1.6], [4.6, .4]], Y, 1); E(.4, -11.4, 2.1, 2.1, ['#7ff0dd', '#d6fff6', '#2f9f9c']); } },
    night: { name: 'Nightcap', how: 'Open the app 7 days in a row', at: () => [day(), 7], d(P, E) { P([[5, 0], [3.2, -5.4], [-1, -8.4], [-6.6, -7.6], [-10.4, -2.6], [-10.6, 3], [-8, 2], [-7, -2.4], [-4.8, -4], [-5, 0]], ['#5f7fe0', '#a9c2ff', '#33479c']); P([[-1.4, -8.2], [1.6, -6.8], [.4, -1], [-2.6, -1]], WH, 1); E(-9.6, 4.2, 2, 2, Y); P([[-5.8, -1.6], [5.8, -1.6], [6, 1.4], [-6, 1.4]], WH); } },
    prop: { name: 'Propeller hat', how: 'Open the app 14 days in a row', at: () => [day(), 14], move: 1, d(P, E, f) { P([[-5.2, .8], [-4.8, -3], [-2, -5.6], [2, -5.6], [4.8, -3], [5.2, .8]], RD); P([[-1.7, .8], [-1.5, -5.6], [1.5, -5.6], [1.7, .8]], Y, 1); P([[-5.2, .8], [-4.8, -3], [-3.6, -4.2], [-3.4, .8]], ['#5dc8ff', '#c2ecff', '#22709f'], 1); P([[-.7, -5.4], [.7, -5.4], [.7, -8], [-.7, -8]], WH); const w = f ? 7.4 : 3; P([[-w, -9.4], [w, -9.4], [w, -7.6], [-w, -7.6]], ['#7ff0dd', '#d6fff6', '#2f9f9c']); } },
    cap: { name: 'Team cap', how: 'Fly through 10 gates in Zone Out', at: () => [zn(), 10], d(P, E) { P([[3, -2], [10.6, -.6], [10.4, 1.2], [3, 1.4]], ['#ff9a3d', '#ffc98a', '#b8561c']); P([[-5.2, 1.2], [-4.9, -3], [-2.2, -5.8], [2.2, -5.8], [4.9, -3], [5.2, 1.2]], ['#2f9f9c', '#7ff0dd', '#1a5d66']); P([[1.4, -4.8], [4, -3.4], [4.4, -.4], [1.4, -.4]], WH, 1); E(-.2, -6, 1, .8, ['#ff9a3d', '#ffc98a', '#b8561c']); } },
    halo: { name: 'Halo', how: 'Fly through 40 gates in Zone Out', at: () => [zn(), 40], move: 1, d(P, E, f) { E(0, -5.4 - f * .8, 6.2, 2.3, Y, 0, .55); } },
    wizard: { name: 'Wizard hat', how: 'Get 10 in a row in Who\'s That?', at: () => [mem.get('whos', 0), 10], d(P, E) { const V = ['#7a4fd0', '#b89aff', '#452a8a']; P([[-5.6, -.6], [-2, -8.6], [-5.6, -13.4], [2.6, -10.6], [5.6, -.6]], V); P([[-5.6, -.6], [-4.8, -2.8], [4.9, -2.8], [5.6, -.6]], Y, 1); E(.9, -6, 1.3, 1.3, Y, 1); E(-1.2, -10.6, .8, .8, Y, 1); P([[-9.4, .8], [-7, -1.2], [7, -1.2], [9.4, .8]], V); } },
    band: { name: '6am headband', how: 'Win 3 fights in a row', at: () => [fi(), 3], d(P, E) { P([[-4.6, 1.6], [-10, 2.6], [-9.4, 5.4], [-7.6, 4.2], [-6.6, 6.8], [-4.4, 3.6]], RD); P([[-5.4, .2], [5.6, -.6], [6, 2.4], [-5.4, 3.6]], RD); P([[-5.2, 1.5], [5.8, .4], [5.8, 1.3], [-5.2, 2.4]], WH, 1); } },
    crown: { name: 'Crown', how: 'Win 6 fights in a row', at: () => [fi(), 6], d(P, E) { P([[-5.2, 1], [-6, -6.4], [-2.8, -3], [0, -7.8], [2.8, -3], [6, -6.4], [5.2, 1]], Y); E(0, -1.6, 1.3, 1.3, RD, 1); for (const x of [-3.6, 3.6]) E(x, -1.2, .9, .9, ['#5dc8ff', '#c2ecff', '#22709f'], 1); } },
    top: { name: 'Top hat', how: 'Beat him 3 times in a row in Pairs', at: () => [mem.get('pairrow', 0), 3], d(P, E) { const K = ['#3b3270', '#7a6cc0', '#231c4a']; P([[-4.6, -.6], [-5, -9.8], [5, -9.8], [4.6, -.6]], K); P([[-4.7, -1.2], [-4.8, -3.6], [4.8, -3.6], [4.7, -1.2]], RD, 1); P([[-8, -1.2], [8, -1.2], [8, .8], [-8, .8]], K); } }
  };
  function make(id, u, f) {
    const key = id + u.toFixed(2) + f; if (memo.has(key)) return memo.get(key); const W = Math.ceil(24 * u) + 4, H = Math.ceil(24 * u) + 4, cx = W / 2, cy = Math.round(16 * u) + 2, { N, put } = Pets.mould(W, H);
    L[id].d((P, c, flat) => { const Q = P.map(([x, y]) => [cx + x * u, cy + y * u]); put((x, y) => { let t = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > y) !== (Q[j][1] > y) && x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) t = !t; return t; }, c[0], flat ? { line: false } : { shade: 1, light: c[1], dark: c[2] }); },
      (x, y, a, b, c, flat, hole) => { const X = cx + x * u, V = cy + y * u, A = Math.max(.8, a * u), B = Math.max(.8, b * u), r = (p, q, k) => ((p - X) / (A * k)) ** 2 + ((q - V) / (B * k)) ** 2; put((p, q) => r(p, q, 1) <= 1 && !(hole && r(p, q, hole) < 1), c[0], flat ? { line: false } : { shade: 1, light: c[1], dark: hole ? '' : c[2] }); }, f);
    const o = { N, W, H, cx, cy }; if (memo.size > 300) memo.clear(); memo.set(key, o); return o;
  }
  const has = () => mem.get('hats', {}), on = () => { const h = mem.get('hat', ''); return L[h] && has()[h] ? h : ''; };
  function draw(g, X, Y, u, dir = 1, dark = false, id = on()) {
    if (!id) return; const o = make(id, Math.max(.34, u), L[id].move && !matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.floor(Date.now() / 110) % 2 : 0), x0 = Math.round(dir > 0 ? X - o.cx : X + o.cx - o.W), y0 = Math.round(Y - o.cy);
    for (let j = 0; j < o.H; j++) for (let i = 0; i < o.W; i++) { const c = o.N[j][i]; if (c === '.') continue; g.fillStyle = dark ? '#fff' : c === 'k' ? '#1a1033' : c; g.fillRect(x0 + (dir > 0 ? i : o.W - 1 - i), y0 + j, 1, 1); }
  }
  /* a picture for the shelf. Not won yet: only its shadow */
  function icon(cv, id, won) { cv.width = 34; cv.height = 30; const g = cv.getContext('2d'); const o = make(id, 1.15, 0); let a = 99, b = 0, c = 99, d = 0; o.N.forEach((r, y) => r.forEach((q, x) => { if (q !== '.') { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } })); const x0 = Math.round(17 - (a + b + 1) / 2), y0 = Math.round(15 - (c + d + 1) / 2); o.N.forEach((r, y) => r.forEach((q, x) => { if (q === '.') return; g.fillStyle = !won ? '#1a1033' : q === 'k' ? '#1a1033' : q; g.fillRect(x0 + x, y0 + y, 1, 1); })); }
  /* days in a row, and has he won a new one? */
  function check() {
    const t = today(), d = mem.get('days', {}); if (d.d !== t) { const y = new Date(); y.setDate(y.getDate() - 1); const p = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`; mem.set('days', { d: t, n: d.d === p ? (d.n || 0) + 1 : 1 }); }
    const h = has(), N = Object.keys(L).filter(k => { const [a, b] = L[k].at(); return !h[k] && a >= b; }); if (!N.length) return; for (const k of N) h[k] = t; mem.set('hats', h); if (!on()) mem.set('hat', N[0]); fun.news(N.map(k => ({ hat: k, name: L[k].name })));
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  return { L, has, on, draw, icon, check, wear(k) { mem.set('hat', k); } };
})();
