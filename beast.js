'use strict';
/* The buddy: an original crystal beast with a scarf. Built from shapes, so it can bite, crouch, blink and grow. */
const Beast = (() => {
  const SIZE = [null, { k: .5, hs: 1.62, W: 28, H: 25 }, { k: .74, hs: 1.24, W: 35, H: 30 }, { k: 1, hs: 1.02, W: 43, H: 35 }, { k: 1.14, hs: 1, W: 50, H: 43 }], memo = new Map();
  /* letters: k outline, b body, l light, d dark, g crystal, G crystal shade, r scarf, R scarf shade, y stripe, w white, m mouth, t tongue */
  function sculpt(s, { step = 0, mouth = 0, eye = 'cool', sway = 0, duck = 0, full = 0 } = {}, z = 1) {
    const key = [s, step, mouth.toFixed(1), eye, sway, duck, full, z].join(); if (memo.has(key)) return memo.get(key);
    const { k: k0, hs, W: w0, H: h0 } = SIZE[s], k = k0 * z, W = Math.ceil(w0 * z), H = Math.ceil(h0 * z), N = Array.from({ length: H }, () => Array(W).fill('.')), ground = H - 1, cx = W * (s === 1 ? .42 : .45);
    const F = ([x, y]) => [cx + (x - 17) * k, ground - (29 - y) * k + duck * z * Math.max(0, (24 - y) / 12)], neck = F([21.5, 13.5]), J = ([x, y]) => [neck[0] + (x - 21.5) * k * hs, neck[1] + (y - 13.5) * k * hs + duck * z * .5];
    const put = (hit, c, { shade = 0, light = '', dark = '', line = true } = {}) => {
      const m = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hit(x + .5, y + .5)) m.push([x, y]); const on = new Set(m.map(([x, y]) => y * W + x));
      if (line) for (const [x, y] of m) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && !on.has(Y * W + X)) N[Y][X] = 'k'; }
      for (const [x, y] of m) N[y][x] = dark && (!on.has((y + shade) * W + x) || !on.has(y * W + x - shade)) ? dark : light && (!on.has((y - 1) * W + x) || !on.has((y - 1) * W + x + 1)) ? light : c;
    };
    const ell = (M, x, y, a, b, sc = 1) => { const [X, Y] = M([x, y]), A = a * k * sc, B = b * k * sc; return (p, q) => ((p - X) / A) ** 2 + ((q - Y) / B) ** 2 <= 1; };
    const poly = (M, P) => { const Q = P.map(M); return (x, y) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > y) !== (Q[j][1] > y) && x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; return c; }; };
    const skin = { shade: Math.max(1, Math.round(1.7 * k)), light: 'l', dark: 'd' }, gem = { shade: 1, light: 'w', dark: 'G' }, a = step === 1 ? 2.4 : step === 2 ? -2.4 : 0, sy = sway;
    if (s === 4) { put(poly(F, [[14, 12], [4, -4 + sy], [9, 0], [11, -7 + sy], [14.5, -1], [18, 11]]), 'g', gem); }
    /* tail with its lantern */
    const T = s === 1 ? [[7.5, 20], [4, 18], [2, 14.5 + sy]] : [[8.5, 18], [4.5, 16.5], [1.5, 13], [.5, 8.5 + sy]]; T.forEach(([x, y], i) => put(ell(F, x, y, 3 - i * .45, 2.8 - i * .4), 'b', skin)); T.slice(0, 2).forEach(([x, y], i) => put(ell(F, x + .6, y, 2.6 - i * .4, 2.2), 'b', { line: false }));
    const [lx, ly] = T[T.length - 1]; put(poly(F, [[lx - 1.6, ly - 1], [lx - 4.2, ly - 4.6], [lx - 2.4, ly - 9.4], [lx + 4.4, ly - 10.4], [lx + .6, ly - 7], [lx + .8, ly - 4.6], [lx + 2.2, ly - 1.4]]), 'g', gem);
    /* far legs, back plates, body */
    put(poly(F, [[11 - a, 20], [15 - a, 20], [15 - a, 29.5], [10.6 - a, 29.5]]), 'd'); put(poly(F, [[20.6 + a, 19], [24.4 + a, 19], [25 + a, 29.5], [20.8 + a, 29.5]]), 'd');
    if (s > 1) for (const [x, y, h] of s === 2 ? [[10.5, 14, 5], [15.5, 12, 5.5]] : [[8, 15, 4.6], [12, 13, 6.4], [16.4, 11.6, 6.8]]) put(poly(F, [[x - 2.4, y + 2], [x - 3, y - h], [x + 2.6, y + 1.4]]), 'g', gem);
    put(ell(F, 14, 19 + full * .6, 8.2 + full, 6 + full * 1.2), 'b', skin); put(ell(F, 19, 17, 5.4, 6), 'b', skin); put(ell(F, 15.5, 18, 6.4, 4.6), 'b', { line: false }); put(ell(F, 17, 21.4 + full, 5.6 + full, 2.6 + full * .5), 'l', { line: false });
    /* near legs */
    put(poly(F, [[6.6 + a, 19], [12.2 + a, 19], [11.6 + a, 29.5], [6.6 + a, 29.5]]), 'b', skin); put(ell(F, 9.8 + a * .5, 20.4, 4, 3.8), 'b', skin); put(poly(F, [[16.6 - a, 19], [21 - a, 18.5], [21 - a, 29.5], [16.8 - a, 29.5]]), 'b', skin);
    for (const x of [11 + a, 20.4 - a]) { const [p] = F([x, 29]); if (k > .6) for (let i = 0; i < 2; i++) { const X = Math.round(p) - i * 2; if (X >= 0 && X < W && N[H - 1][X] !== '.') N[H - 1][X] = 'w'; } }
    /* head: horn, jaw, skull, muzzle */
    put(poly(J, s === 1 ? [[20.5, 7.4], [16, 2.6], [23.6, 5.6]] : s === 4 ? [[20.4, 8], [10, -1.4], [15.8, 1.4], [24.4, 4.4]] : [[20.4, 8], [12, 1], [17, 2.6], [24.4, 4.8]]), 'g', gem);
    if (mouth > 0) put(poly(J, [[24, 11], [32.4, 11.4], [30.6, 13.5 + mouth * 5.4], [23.4, 14]]), 'm');
    put(poly(J, [[22, 11.6], [25.5, 12.6 + mouth * 1.4], [31.6, 12.8 + mouth * 5.2], [30.4, 14.8 + mouth * 5.4], [24, 16 + mouth * 2]]), 'b', { ...skin, light: '' }); if (mouth > .4) put(poly(J, [[25.5, 13 + mouth], [30, 13 + mouth * 3.8], [29, 13.6 + mouth * 4.6], [25, 14.4 + mouth * 2]]), 't', { line: false });
    put(ell(J, 23.6, 9, 5.2, 4.7, hs), 'b', skin); put(poly(J, [[24, 5.4], [29.4, 6.8], [34.4, 9.4], [34, 12], [24, 13]]), 'b', skin); put(poly(J, [[21.6, 7.4], [27, 7.4], [28, 11.6], [22, 12]]), 'b', { line: false });
    put(poly(J, s === 1 ? [[23.4, 5.6], [22, .6], [26.8, 5]] : [[23.8, 5.6], [20.4, -2], [27.4, 5]]), 'b', skin);
    const at = (x, y, c) => { const [p, q] = J([x, y]), X = Math.floor(p), Y = Math.floor(q); if (N[Y]?.[X] !== undefined) N[Y][X] = c; }, [ex, ey] = J([27.2, 8.6]).map(Math.floor), dot = (x, y, c) => { if (N[ey + y]?.[ex + x] !== undefined) N[ey + y][ex + x] = c; }, big = k * hs > .95;
    at(33.4, 9.8, 'k'); if (mouth > 0 || s > 1) { at(31, 12.6, 'w'); if (big) at(31, 13.6, 'w'); at(27.4, 12.9, 'w'); }
    if (eye === 'shut') { for (let i = -2; i < 2; i++) dot(i, 0, 'k'); } else if (eye === 'happy') { dot(-2, 0, 'k'); dot(-1, -1, 'k'); dot(0, -1, 'k'); dot(1, 0, 'k'); }
    else if (eye === 'wide') { for (let i = -2; i < 2; i++) for (let j = -2; j < 1; j++) dot(i, j, 'w'); dot(0, -1, 'k'); dot(0, 0, 'k'); dot(-1, -1, 'k'); dot(-1, 0, 'k'); dot(0, -1, 'w'); for (let i = -2; i < 2; i++) dot(i, -3, 'k'); }
    else if (eye === 'sad') { for (const [x, y, c] of big ? [[-3, 0, 'k'], [-2, -1, 'k'], [-1, -2, 'k'], [0, -3, 'k'], [1, -3, 'k'], [-2, 0, 'w'], [-1, 0, 'k'], [0, 0, 'k'], [1, 0, 'w'], [-1, -1, 'w'], [0, -1, 'k'], [1, -1, 'w'], [0, -2, 'w'], [1, -2, 'w'], [0, 1, 'a'], [0, 2, 'a'], [1, 1, 'a']] : [[-2, -1, 'k'], [-1, -2, 'k'], [0, -2, 'k'], [-1, 0, 'k'], [0, 0, 'w'], [-1, -1, 'w'], [0, -1, 'w'], [0, 1, 'a'], [0, 2, 'a']]) dot(x, y, c); }
    else { /* a slanted, glowing eye under a heavy brow */ for (const [x, y, c] of big ? [[-3, -2, 'k'], [-2, -2, 'k'], [-1, -1, 'k'], [0, -1, 'k'], [1, 0, 'k'], [2, 0, 'k'], [-3, -1, 'e'], [-2, -1, 'w'], [-2, 0, 'e'], [-1, 0, 'w'], [0, 0, 'w'], [-1, 1, 'd'], [0, 1, 'e'], [1, 1, 'd']] : [[-2, -1, 'k'], [-1, -1, 'k'], [0, 0, 'k'], [1, 0, 'k'], [-2, 0, 'w'], [-1, 0, 'w'], [-1, 1, 'e'], [0, 1, 'w']]) dot(x, y, c); }
    /* the scarf, with two loose ends in the wind */
    const R = (P, c) => put(poly(F, P), c, { shade: 1, dark: 'R' }), q = s === 1 ? 1.5 : 0; R([[17, 14 + q], [11, 11 - sy + q], [5.5, 12.4 + sy + q], [6.4, 15 + sy + q], [11.4, 14 - sy + q], [17.4, 17 + q]], 'r'); if (s > 1) R([[16.6, 14.4], [12.4, 15 + sy], [8.4, 18.6 - sy], [10.2, 20.4 - sy], [13.6, 17.6 + sy], [17.6, 17.4]], 'r');
    R([[15.8, 12.8 + q], [19, 15.2 + q], [24.4, 14.6 + q], [24.8, 17.6 + q], [19, 18.8 + q], [15.4, 16.4 + q]], 'r');
    if (s === 4) for (const [x, y] of [[9, 21], [11, 18.6], [14, 17.4], [18, 20]]) { const [p, r] = F([x, y]); const X = Math.floor(p), Y = Math.floor(r); if (N[Y]?.[X]) { N[Y][X] = 'g'; if (N[Y][X + 1]) N[Y][X + 1] = 'g'; } }
    const [mx, my] = J([32, 12.6]), out = { N, W, H, mx, my, hx: J([24, 4])[0], hy: J([24, 4.4])[1], hu: k * hs * .98 }; if (memo.size > 700) memo.clear(); memo.set(key, out); return out;
  }
  const EGG = ['.....kkkk.....', '...kkllbbkk...', '..kllbbgbbbk..', '..klbbbgGbbk..', '.klbgbbbbbbdk.', '.kbbgGbbbgbdk.', 'kkrrrrrrrrrrkk', 'krryyrryyrryrk', '.kRRRRRRRRRRk.', '.kbbbrrkbbgdk.', '.kbgbrRkbbGdk.', '.kbbgRkbbbddk.', '..kbbkbbbddk..', '...kkddddkk...', '.....kkkk.....'];
  return { sculpt, EGG };
})();
