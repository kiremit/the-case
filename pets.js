'use strict';
/* the other two pets. Same letters as the first one (see beast.js), so every scene and game can use them */
const Pets = (() => {
  const memo = new Map();
  function mould(W, H) {
    const N = Array.from({ length: H }, () => Array(W).fill('.')), put = (hit, c, { shade = 0, light = '', dark = '', line = true } = {}) => { const m = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hit(x + .5, y + .5)) m.push([x, y]); const on = new Set(m.map(([x, y]) => y * W + x)); if (line) for (const [x, y] of m) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && !on.has(Y * W + X)) N[Y][X] = 'k'; } for (const [x, y] of m) N[y][x] = dark && (!on.has((y + shade) * W + x) || !on.has(y * W + x - shade)) ? dark : light && (!on.has((y - 1) * W + x) || !on.has((y - 1) * W + x + 1)) ? light : c; };
    return { N, put };
  }
  function eyes(N, ex, ey, eye, big) {
    const dot = (x, y, c) => { if (N[ey + y]?.[ex + x] !== undefined) N[ey + y][ex + x] = c; }; if (eye === 'shut') for (let i = -2; i < 2; i++) dot(i, 0, 'k'); else if (eye === 'happy') { dot(-2, 0, 'k'); dot(-1, -1, 'k'); dot(0, -1, 'k'); dot(1, 0, 'k'); } else if (eye === 'wide') { for (let i = -2; i < 2; i++) for (let j = -2; j < 1; j++) dot(i, j, 'w'); dot(0, 0, 'k'); dot(-1, -1, 'k'); dot(-1, 0, 'k'); for (let i = -2; i < 2; i++) dot(i, -3, 'k'); }
    else if (eye === 'sad') for (const [x, y, c] of [[-2, -1, 'k'], [-1, -2, 'k'], [0, -2, 'k'], [-1, 0, 'k'], [0, 0, 'w'], [-1, -1, 'w'], [0, -1, 'w'], [0, 1, 'a'], [0, 2, 'a']]) dot(x, y, c); else for (const [x, y, c] of big ? [[-2, -2, 'k'], [-1, -2, 'k'], [0, -2, 'k'], [1, -1, 'k'], [-2, -1, 'w'], [-1, -1, 'k'], [0, -1, 'k'], [-2, 0, 'w'], [-1, 0, 'k'], [0, 0, 'w'], [1, 0, 'w'], [-1, 1, 'd'], [0, 1, 'd']] : [[-2, -1, 'k'], [-1, -1, 'k'], [0, -1, 'k'], [-2, 0, 'w'], [-1, 0, 'k'], [0, 0, 'k']]) dot(x, y, c);
  }
  function make(id, dims, body) {
    return (s, { step = 0, mouth = 0, eye = 'cool', sway = 0, duck = 0, full = 0 } = {}, z = 1) => {
      const key = [id, s, step, mouth.toFixed(1), eye, sway, duck, full, z].join(); if (memo.has(key)) return memo.get(key); const [k0, w0, h0, ox] = dims[s], k = k0 * z, W = Math.ceil(w0 * z), H = Math.ceil(h0 * z), { N, put } = mould(W, H), g = H - 1;
      const F = ([x, y]) => [(ox + x * k0) * z, g - (30 - y) * k + duck * z * Math.max(0, (25 - y) / 13)], ell = (x, y, a, b, c, o) => { const [X, Y] = F([x, y]), A = a * k, B = b * k; put((p, q) => ((p - X) / A) ** 2 + ((q - Y) / B) ** 2 <= 1, c, o); }, poly = (P, c, o) => { const Q = P.map(F); put((x, y) => { let t = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > y) !== (Q[j][1] > y) && x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) t = !t; return t; }, c, o); }, at = (x, y, c) => { const [p, q] = F([x, y]), X = Math.floor(p), Y = Math.floor(q); if (N[Y]?.[X] !== undefined) N[Y][X] = c; };
      const skin = { shade: Math.max(1, Math.round(1.7 * k)), light: 'l', dark: 'd' }, gem = { shade: 1, light: 'w', dark: 'G' }, a = step === 1 ? 2.2 : step === 2 ? -2.2 : 0, [m, h] = body({ s, ell, poly, at, F, skin, gem, a, sy: sway, mouth, full, k, eye: (x, y) => { const [p, q] = F([x, y]); eyes(N, Math.floor(p), Math.floor(q), eye, k > .7); } }), [mx, my] = F(m), [hx, hy] = F(h), out = { N, W, H, mx, my, hx, hy }; if (memo.size > 700) memo.clear(); memo.set(key, out); return out;
    };
  }
  /* the eater: round, tusks, a bib. Gets horns and back plates */
  const chonk = make('c', [null, [.6, 28, 23, 1], [.78, 37, 30, 1.5], [.94, 44, 38, 2], [1.06, 50, 44, 2.5]], ({ s, ell, poly, at, skin, gem, a, sy, mouth: m, full, k, eye }) => {
    const nl = { line: false }, j = m * 4.4; ell(3.4, 19 + sy * .6, 2.6, 2.6, 'b', skin); ell(1.8, 16.6 + sy, 1.8, 1.9, 'l');
    poly([[11 - a, 24], [16 - a, 24], [16 - a, 30], [11 - a, 30]], 'd'); poly([[23 + a, 24], [28 + a, 24], [28 + a, 30], [23 + a, 30]], 'd');
    if (s > 2) for (const [x, y, h] of [[6, 12.6, 4.4], [11, 9.4, 5.6], [16.6, 7.8, 5.6]]) poly([[x - 2.6, y + 2.4], [x - 2.4, y - h], [x + 3, y + 1]], 'g', gem);
    ell(16, 18.6 - full * .3, 13.4 + full * 1.2, 11 + full * 1.1, 'b', skin); ell(18, 22.6, 9.6 + full, 5.6 + full * .5, 'l', nl);
    ell(9 + a, 27.6, 3.8, 2.7, 'b', skin); ell(22 - a, 27.6, 3.8, 2.7, 'b', skin); for (const x of [11, 24]) { at(x + (x < 20 ? a : -a), 28.6, 'w'); at(x - 2 + (x < 20 ? a : -a), 28.6, 'w'); }
    ell(20.4, 5.8 + sy * .3, 2.8, 3, 'b', skin); ell(20.4, 6.2 + sy * .3, 1.3, 1.5, 't', nl);
    if (s === 4) { poly([[19, 4], [13, 1], [12.6, -5], [16, -8], [16.4, -3.4], [22, 1.4]], 'g', gem); }
    ell(26.4, 13, 9.4, 8.6, 'b', skin); if (m > 0) { ell(30.6, 18 + j * .8, 7.4, 3 + j * .72, 'b', skin); ell(31.2, 17 + j * .74, 6, .8 + j * .74, 'm', nl); if (m > .3) ell(30.6, 18 + j * 1.3, 4, 1 + j * .2, 't', nl); }
    ell(32, 15.4, 6.2, 3.6, 'b', skin); ell(27, 15.6, 5, 3.2, 'b', nl); if (!m) { for (const x of [28, 29.5, 31, 32.5, 34]) at(x, 18.2, 'k'); }
    /* tusks point up from the lower jaw */
    const ty = 18.6 + j * 1.35; if (s === 1) poly([[31, ty], [32, ty - 3], [33.4, ty]], 'w'); else for (const x of [28.6, 34]) poly([[x, ty + .4], [x + .8, ty - (s > 2 ? 5 : 3.8)], [x + 2.6, ty + .4]], 'w', { shade: 1, dark: 'y' });
    at(36.4, 14, 'k'); at(34.6, 13.6, 'k'); at(24.4, 16.6, 't'); at(23.2, 16.6, 't'); if (s > 2) poly([[22, 6], [18.4, 1.6], [20, -3], [24.4, -4.4], [23, -.8], [27.4, 4.6]], 'g', gem); eye(29.4, 11);
    poly([[17.4, 19.4], [24, 21.6], [23.6, 28 - (s === 1 ? 2 : 0)], [16.6, 26]], 'r', { shade: 1, dark: 'R' }); at(20, 22.6, 'y'); at(21.6, 24.6, 'y'); if (s > 1) at(19, 25, 'y'); return [[33, 17 + j * .5], [25, 4]];
  });
  /* the gamer: slim, big ears, headphones. Gets more tails and a visor */
  const ace = make('a', [null, [.62, 25, 26, 1.5], [.8, 33, 33, 2.5], [.98, 41, 39, 3.5], [1.1, 48, 45, 5]], ({ s, ell, poly, at, skin, gem, a, sy, mouth: m, full, eye }) => {
    const nl = { line: false }, tail = (P, tip) => { P.forEach(([x, y], i) => ell(x, y, 2.2 - i * .12 + (i === P.length - 1 ? .5 : 0), 2.2 - i * .1 + (i === P.length - 1 ? .5 : 0), i === P.length - 1 ? tip : 'b', i === P.length - 1 ? gem : skin)); P.slice(0, -1).forEach(([x, y]) => ell(x + .6, y, 1.5, 1.5, 'b', nl)); };
    if (s === 4) tail([[8, 19], [5, 21.4], [1.6, 21], [-1.4, 18.4 + sy]], 'g'); if (s > 2) tail([[8, 17.6], [6.4, 13], [7, 8.4], [9.4, 4.4 - sy]], 'g'); tail(s === 1 ? [[8, 18], [5, 16], [4, 12.4 + sy]] : [[8, 18], [4.4, 16.4], [2, 12.6], [2.4, 8 + sy]], 'g');
    poly([[10.6 - a, 20], [13.6 - a, 20], [13 - a, 30], [10.4 - a, 30]], 'd'); poly([[20 + a, 19], [23 + a, 19], [22.8 + a, 30], [20.2 + a, 30]], 'd');
    ell(14, 18.4 + full * .4, 7.8 + full, 4.6 + full, 'b', skin); ell(19.4, 17, 4.8, 5.2, 'b', skin); ell(15.6, 18, 6, 3.6, 'b', nl); ell(19.6, 18.6 + full * .5, 3.4 + full * .6, 3 + full * .4, 'l', nl); if (s > 2) poly([[14.6, 14.6], [10.6, 18.6], [13, 18.6], [11.8, 22], [16.2, 17.4], [13.8, 17.4]], 'g', nl);
    poly([[7.6 + a, 19], [12 + a, 19], [11 + a, 30], [7.8 + a, 30]], 'b', skin); ell(10 + a * .5, 19.4, 3.2, 3.4, 'b', skin); poly([[16.8 - a, 19], [20.4 - a, 19], [20 - a, 30], [17 - a, 30]], 'b', skin); for (const x of [7.8 + a, 17 - a]) poly([[x - .3, 25], [x + 3.4, 25], [x + 3.3, 27], [x - .2, 27]], 'r', nl);
    poly([[18.4, 7.6], [15, -4.4 + sy], [23.4, 3.6]], 'b', skin); poly([[18.8, 5.4], [16.8, -1 + sy], [21.4, 3.8]], 't', nl); if (m > 0) { poly([[24, 13], [31.6, 13.4], [30, 14.6 + m * 5], [23.4, 15.4]], 'm'); } poly([[21, 12.4], [25, 14 + m * 1.4], [31, 13.8 + m * 4.6], [29.6, 15.6 + m * 4.8], [23, 16.4 + m * 1.6]], 'b', { ...skin, light: '' }); if (m > .4) poly([[25, 14.4 + m], [29.4, 14.2 + m * 3.4], [28.4, 14.8 + m * 4], [24.6, 15.4 + m * 1.8]], 't', nl);
    ell(23.4, 9.8, 6.6, 5.6, 'b', skin); poly([[25, 8.4], [30, 9.6], [33.6, 11.6], [32.6, 13.8], [24, 14.6]], 'b', skin); poly([[21, 8.6], [27.4, 8.8], [28, 13], [21.6, 13.4]], 'b', nl); poly([[25.6, 13], [31.6, 12.6], [31, 13.6], [25.4, 14.4]], 'l', nl); poly([[23.6, 5.4], [24.4, -5.6 + sy * .5], [29, 6]], 'b', skin);
    at(32.6, 11.6, 'k'); at(33.4, 11.6, 'k'); if (s > 1) { poly([[17.6, 9], [18.6, 4.4], [22, 2.6], [25.6, 3], [27.4, 5.2], [26.2, 6], [24.6, 4.8], [21.8, 4.6], [19.8, 6.4], [19.4, 9]], 'r', { shade: 1, dark: 'R' }); ell(19.4, 10.6, 2.9, 3.5, 'r', { shade: 1, dark: 'R' }); ell(19.4, 10.6, 1.3, 1.6, 'g', nl); }
    if (s === 4) poly([[21.6, 5.6], [30.6, 5.8], [31.4, 7.6], [22, 7.6]], 'g', gem); eye(28, 11); return [[31, 14], [24, 1]];
  });
  /* key in the storage, first name, steps to grow, and how it grows in words */
  const KIND = { dave: { key: 'pal', name: 'Dave', step: [0, 3, 10, 30, 100], how: 'Grows with every card you collect. His color is the type you have most.', unit: ['more card', 'more cards'], sculpt: Beast.sculpt }, chonk: { key: 'pal2', name: 'Chonk', step: [0, 2, 8, 20, 45], how: 'Grows only when you feed him. He eats a copy, so your cards stay. His color is what he eats most.', unit: ['more meal', 'more meals'], sculpt: chonk }, ace: { key: 'pal3', name: 'Ace', step: [0, 15, 60, 200, 600], how: 'Grows only when he plays. Pick him and win games. His color is his favorite game.', unit: ['more XP', 'more XP'], sculpt: ace } };
  const PLAYS = { run: 'Fire', sky: 'Water', fight: 'Fighting', pairs: 'Psychic', duel: 'Lightning' };
  return { KIND, PLAYS };
})();
