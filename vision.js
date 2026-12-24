'use strict';
/* Finds the card in a photo, straightens it, and lines it up with a catalog picture. Runs on the phone. */
const CW = 63, CH = 88;
function pixels(cv, w) {
  const s = cv.width > w ? smaller(cv, w) : cv, d = s.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, s.width, s.height).data;
  return { w: s.width, h: s.height, d, k: s.width / cv.width };
}
function blur(P, r) {
  const { w, h } = P, out = new Float32Array(w * h * 3), tmp = new Float32Array(w * h * 3), n = r * 2 + 1;
  for (let c = 0; c < 3; c++) {
    for (let y = 0; y < h; y++) for (let x = 0, s = 0; x < w; x++) { if (!x) for (let i = -r; i <= r; i++) s += P.d[(y * w + Math.min(w - 1, Math.max(0, i))) * 4 + c]; else s += P.d[(y * w + Math.min(w - 1, x + r)) * 4 + c] - P.d[(y * w + Math.max(0, x - r - 1)) * 4 + c]; tmp[(y * w + x) * 3 + c] = s / n; }
    for (let x = 0; x < w; x++) for (let y = 0, s = 0; y < h; y++) { if (!y) for (let i = -r; i <= r; i++) s += tmp[(Math.min(h - 1, Math.max(0, i)) * w + x) * 3 + c]; else s += tmp[(Math.min(h - 1, y + r) * w + x) * 3 + c] - tmp[(Math.max(0, y - r - 1) * w + x) * 3 + c]; out[(y * w + x) * 3 + c] = s / n; }
  }
  return out;
}
/* the 3x3 matrix that takes the unit card (0..1, 0..1) to four corners: tl, tr, br, bl */
function homo(q) {
  const [a, b, c, d] = q, dx1 = b[0] - c[0], dx2 = d[0] - c[0], dx3 = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], dy3 = a[1] - b[1] + c[1] - d[1], z = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (dx3 * dy2 - dx2 * dy3) / z, h = (dx1 * dy3 - dx3 * dy1) / z;
  return [b[0] - a[0] + g * b[0], d[0] - a[0] + h * d[0], a[0], b[1] - a[1] + g * b[1], d[1] - a[1] + h * d[1], a[1], g, h];
}
const boxQuad = b => [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]];
const grow = (q, z, dx = 0, dy = 0) => { const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, w = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]); return q.map(p => [cx + (p[0] - cx) * z + dx * w, cy + (p[1] - cy) * z + dy * w]); };
/* dark card on a dark table: brighten the shadows a lot first, so that the thin edge becomes visible */
function lift(P) {
  const { d } = P, H = new Uint32Array(256); let n = 0; for (let i = 0; i < d.length; i += 4) { H[Math.max(d[i], d[i + 1], d[i + 2])]++; n++; }
  let lo = 0, a = 0; while (lo < 200 && (a += H[lo]) < n * .004) lo++; const L = new Float32Array(256), o = Math.max(0, lo - 2); for (let i = 0; i < 256; i++) L[i] = 255 * Math.log(1 + Math.max(0, i - o) / 9) / Math.log(1 + (255 - o) / 9);
  const D = new Float32Array(d.length); for (let i = 0; i < d.length; i++) D[i] = i % 4 === 3 ? 255 : L[d[i]]; return { ...P, d: D };
}
function findCard(cv, box) {
  const a = findIn(cv, box, false); if (a.sure > .8) return a;
  /* bright cards have clear edges already */
  const P = pixels(cv, 120), L = []; for (let y = Math.round((box.y + box.h * .1) * P.k); y < (box.y + box.h * .9) * P.k; y++) for (let x = Math.round((box.x + box.w * .1) * P.k); x < (box.x + box.w * .9) * P.k; x++) { const i = (y * P.w + x) * 4; if (i >= 0 && i < P.d.length) L.push(Math.max(P.d[i], P.d[i + 1], P.d[i + 2])); }
  L.sort((p, q) => p - q); if (L[L.length >> 1] > 125) return a;
  const b = findIn(cv, box, true); return b.sure > a.sure + .04 ? b : a;
}
/* straight edges near each side of the frame, then the four that make the best card */
function findIn(cv, box, dark) {
  const P0 = pixels(cv, 300), P = dark ? lift(P0) : P0, { w, h, k } = P, B = blur(P, 2), gx = new Float32Array(w * h), gy = new Float32Array(w * h);
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x; let a = 0, b = 0;
    for (let c = 0; c < 3; c++) { a = Math.max(a, Math.abs(B[(i + 2) * 3 + c] - B[(i - 2) * 3 + c])); b = Math.max(b, Math.abs(B[(i + 2 * w) * 3 + c] - B[(i - 2 * w) * 3 + c])); }
    gx[i] = a; gy[i] = b;
  }
  const bx = box.x * k, by = box.y * k, bw = box.w * k, bh = box.h * k;
  /* what lies behind the card: a plain area that is connected all around and reaches the edges of the photo */
  let back = null; const islands = [];
  for (const lim of [7, 10, 14, 19]) {
    const id = new Int32Array(w * h), st = []; let n = 0, top = null;
    for (let p = 0; p < w * h; p++) {
      const X = p % w, Y = p / w | 0; if (id[p] || (X > 5 && X < w - 6 && Y > 5 && Y < h - 6) || Math.max(gx[p], gy[p]) >= lim || X < 2 || Y < 2 || X > w - 3 || Y > h - 3) continue;
      n++; st.push(p); id[p] = n; let c = 0, a0 = w, a1 = 0, b0 = h, b1 = 0;
      while (st.length) { const q = st.pop(), a = q % w, b = q / w | 0; c++; if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b; for (const t of [q - 1, q + 1, q - w, q + w]) { const u = t % w, v = t / w | 0; if (u > 1 && v > 1 && u < w - 2 && v < h - 2 && !id[t] && Math.max(gx[t], gy[t]) < lim) { id[t] = n; st.push(t); } } }
      if (a1 - a0 > w * .8 && b1 - b0 > h * .8 && (!top || c > top.c)) top = { n, c };
    }
    if (!top) continue;
    /* grow it by two pixels, since the edge itself is not flat */
    let m = new Uint8Array(w * h); for (let p = 0; p < w * h; p++) m[p] = id[p] === top.n ? 1 : 0;
    for (let z = 0; z < 2; z++) { const o = m.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const p = y * w + x; if (m[p - 1] || m[p + 1] || m[p - w] || m[p + w]) o[p] = 1; } m = o; }
    const mid = Math.round(by + bh / 2) * w + Math.round(bx + bw / 2), on = new Uint8Array(w * h); let s0 = -1; for (let d = 0; d < bw * .25 && s0 < 0; d++) for (const t of [mid + d, mid - d, mid + d * w, mid - d * w]) if (!m[t]) { s0 = t; break; }
    if (s0 < 0) continue; const q2 = [s0]; on[s0] = 1; let area = 0; const L0 = new Int16Array(h).fill(-1), R0 = new Int16Array(h).fill(-1), T0 = new Int16Array(w).fill(-1), B0 = new Int16Array(w).fill(-1);
    while (q2.length) { const q = q2.pop(), a = q % w, b = q / w | 0; area++; if (L0[b] < 0 || a < L0[b]) L0[b] = a; if (a > R0[b]) R0[b] = a; if (T0[a] < 0 || b < T0[a]) T0[a] = b; if (b > B0[a]) B0[a] = b; for (const t of [q - 1, q + 1, q - w, q + w]) { const u = t % w, v = t / w | 0; if (u > 0 && v > 0 && u < w - 1 && v < h - 1 && !m[t] && !on[t]) { on[t] = 1; q2.push(t); } } }
    const rows = [], cols = []; for (let y = 0; y < h; y++) if (L0[y] >= 0) rows.push(y); for (let x = 0; x < w; x++) if (T0[x] >= 0) cols.push(x);
    /* a straight line through most of the outline, ignoring bumps */
    const fit = (at, P0) => { const P1 = P0.slice(Math.round(P0.length * .12), Math.round(P0.length * .88)); if (P1.length < 30) return null; let best = null; for (let k = 0; k < 90; k++) { const u = P1[(k * 37) % P1.length], v = P1[(k * 61 + (P1.length >> 1)) % P1.length]; if (Math.abs(u - v) < P1.length * .3) continue; const sl = (at[v] - at[u]) / (v - u); let c = 0; for (const t of P1) if (Math.abs(at[u] + sl * (t - u) - at[t]) < 1.6) c++; if (!best || c > best.c) best = { c, u, sl }; } if (!best || best.c < P1.length * .45) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0, c = 0; for (const t of P1) if (Math.abs(at[best.u] + best.sl * (t - best.u) - at[t]) < 1.8) { sx += t; sy += at[t]; sxx += t * t; sxy += t * at[t]; c++; } const sl = (c * sxy - sx * sy) / (c * sxx - sx * sx || 1); return { a: (sy - sl * sx) / c, s: sl, ok: c / P1.length }; };
    const l = fit(L0, rows), rr = fit(R0, rows), t = fit(T0, cols), d = fit(B0, cols); if (!back) back = m; if (!l || !rr || !t || !d) continue;
    /* the mask sits one and a half pixels inside the true edge */
    l.a -= .8; rr.a += .8; t.a -= .8; d.a += .8; const X = (v, u) => { const y = (u.a + u.s * v.a) / (1 - u.s * v.s); return [v.a + v.s * y, y]; }, q = [X(l, t), X(rr, t), X(rr, d), X(l, d)];
    islands.push({ q, ok: Math.min(l.ok, rr.ok, t.ok, d.ok), m }); 
  }
  /* a line's strength: how much of it sits on an edge */
  const val = (G, x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= w || y >= h ? 0 : Math.min(1, G[y * w + x] / 26); };
  const lineV = (x0, s, y0, y1) => { let t = 0, n = 0; for (let y = y0; y <= y1; y += 3) { t += val(gx, x0 + s * (y - (by + bh / 2)), y); n++; } return t / n; };
  const lineH = (yy, s, x0, x1) => { let t = 0, n = 0; for (let x = x0; x <= x1; x += 3) { t += val(gy, x, yy + s * (x - (bx + bw / 2))); n++; } return t / n; };
  const pick = (from, to, f) => {
    const L = []; for (let p = from; p <= to; p += 1) for (let s = -.15; s <= .1501; s += .0125) L.push({ p, s, v: f(p, s) });
    L.sort((a, b) => b.v - a.v); const out = []; for (const l of L) { if (out.length >= 12) break; if (!out.some(o => Math.abs(o.p - l.p) < 3 && Math.abs(o.s - l.s) < .03)) out.push(l); } return out;
  };
  const y0 = by + bh * .2, y1 = by + bh * .8, x0 = bx + bw * .22, x1 = bx + bw * .78;
  const L = pick(Math.max(2, bx - bw * .1), bx + bw * .27, (p, s) => lineV(p, s, y0, y1)), R = pick(bx + bw * .73, Math.min(w - 3, bx + bw * 1.1), (p, s) => lineV(p, s, y0, y1));
  const T = pick(Math.max(2, by - bh * .1), by + bh * .27, (p, s) => lineH(p, s, x0, x1)), D = pick(by + bh * .73, Math.min(h - 3, by + bh * 1.1), (p, s) => lineH(p, s, x0, x1));
  const cy = by + bh / 2, cx = bx + bw / 2, meet = (v, u) => { const y = (u.p + u.s * (v.p - v.s * cy - cx)) / (1 - u.s * v.s); return [v.p + v.s * (y - cy), y]; };
  const all = [];
  for (const l of L) for (const r of R) for (const t of T) for (const d of D) {
    const q = [meet(l, t), meet(r, t), meet(r, d), meet(l, d)], wt = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), wb = Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1]), hl = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]), hr = Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]);
    const asp = (wt + wb) / (hl + hr), off = Math.abs(Math.log(asp / (CW / CH))); if (off > .12 || Math.abs(Math.log(wt / wb)) > .2 || Math.abs(Math.log(hl / hr)) > .14) continue;
    const size = (wt + wb) / 2 / bw; all.push({ q, wt, l, r, t, d, s: l.v + r.v + t.v + d.v - off * 5 - Math.abs(Math.log(wt / wb)) * .8 + Math.min(1.05, size) * 1.3 });
  }
  all.sort((a, b) => b.s - a.s);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], SIDE = [[0, 3, 1, 2, gx], [1, 2, 0, 3, gx], [0, 1, 3, 2, gy], [3, 2, 0, 1, gy]];
  const soft = (G, x, y, lim) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= w || y >= h ? 0 : Math.min(1, G[y * w + x] / lim); };
  const along = (a, b, G, lim) => { let t = 0; for (let i = 5; i <= 55; i++) t += soft(G, a[0] + (b[0] - a[0]) * i / 60, a[1] + (b[1] - a[1]) * i / 60, lim); return t / 51; };
  /* a card's own border is thin. A wide empty strip inside an edge means this is the table, not the card */
  const hollow = (q, n) => { const [i, j, m, l, G] = SIDE[n], z = n > 1 ? CW / CH : 1; let edge = 0, busy = 0; for (const d of [.022, .034, .046, .058, .07, .082]) { const A = mix(q[i], q[m], d * z), B = mix(q[j], q[l], d * z); edge = Math.max(edge, along(A, B, G, 22)); busy += along(A, B, gx, 22) + along(A, B, gy, 22); } return edge < .42 && busy / 12 < .2 ? 1 : 0; };
  const share = (q, n, d) => { const [i, j, m2, l] = SIDE[n], z = d * (n > 1 ? CW / CH : 1), A = mix(q[i], q[m2], z), B = mix(q[j], q[l], z); let t = 0, c = 0; for (let k = 6; k <= 54; k += 2) { const x = Math.round(A[0] + (B[0] - A[0]) * k / 60), y = Math.round(A[1] + (B[1] - A[1]) * k / 60); if (x < 3 || y < 3 || x > w - 4 || y > h - 4) continue; c++; t += back[y * w + x]; } return c ? t / c : .5; };
  const judge = q => {
    const D = (a, b) => Math.hypot(q[a][0] - q[b][0], q[a][1] - q[b][1]), wt = D(0, 1), wb = D(3, 2), hl = D(0, 3), hr = D(1, 2), off = Math.abs(Math.log((wt + wb) / (hl + hr) / (CW / CH))), skew = Math.abs(Math.log(wt / wb)) + Math.abs(Math.log(hl / hr));
    if (off > .13 || skew > .3) return { s: -9, low: 0, off }; const e = SIDE.map(([i, j, , , G]) => along(q[i], q[j], G, 19)), low = Math.min(...e);
    return { s: e[0] + e[1] + e[2] + e[3] + low * 1.6 - off * 9 - skew * 1.2 + Math.min(1.06, (wt + wb) / 2 / bw) * 2.6 - [0, 1, 2, 3].reduce((t, n) => t + hollow(q, n), 0) * 1.5 + (back ? [0, 1, 2, 3].reduce((t, n) => t + share(q, n, -.022) * 1.1 - share(q, n, .025) * 1.6, 0) : 0), low, off };
  };
  const line = (P1, P2, P3, P4) => { const d1 = [P2[0] - P1[0], P2[1] - P1[1]], d2 = [P4[0] - P3[0], P4[1] - P3[1]], z = d1[0] * d2[1] - d1[1] * d2[0] || 1e-9, t = ((P3[0] - P1[0]) * d2[1] - (P3[1] - P1[1]) * d2[0]) / z; return [P1[0] + d1[0] * t, P1[1] + d1[1] * t]; };
  const start = []; for (const o of islands) { if (o.q.flat().every(Number.isFinite)) { const c = judge(o.q); if (c.s > -9) { c.s += o.ok * 1.5; start.push({ q: o.q, ...c, isle: 1 }); } } }
  for (const c of all.slice(0, 400)) { const r = judge(c.q); start.push({ q: c.q, ...r }); } start.sort((a, b) => b.s - a.s);
  let best = start[0]; if (!best || best.s < 0) return { quad: boxQuad(box), sure: 0 };
  const seeds = []; for (const c of start) { if (seeds.length > 7) break; if (!seeds.some(o => o.q.every((p, i) => Math.hypot(p[0] - c.q[i][0], p[1] - c.q[i][1]) < 5))) seeds.push(c); }
  /* many cards have a frame inside the border: from each good start, look for a clear edge a little further out or in */
  for (const { q } of seeds) {
    const reach = [.09, .09, .15, .1].map(r => Math.round(r * bw));
    const opts = SIDE.map(([i, j, , , G], n) => {
      const ox = [-1, 1, 0, 0][n], oy = [0, 0, -1, 1][n], L = [{ a: 0, b: 0 }], near = [];
      for (let a = -6; a <= reach[n]; a++) for (let b = Math.max(-6, a - 6); b <= Math.min(reach[n], a + 6); b++) { if (Math.abs(a + b) < 5) continue; const v = along([q[i][0] + ox * a, q[i][1] + oy * a], [q[j][0] + ox * b, q[j][1] + oy * b], G, 19); if (v > .66) near.push({ a, b, v }); }
      near.sort((x, y) => y.v - x.v); for (const c of near) { if (L.length > 4) break; if (!L.some(o => Math.abs(o.a + o.b - c.a - c.b) < 5)) L.push(c); } return L.map(o => [[q[i][0] + ox * o.a, q[i][1] + oy * o.a], [q[j][0] + ox * o.b, q[j][1] + oy * o.b]]);
    });
    for (const l of opts[0]) for (const r of opts[1]) for (const t of opts[2]) for (const d of opts[3]) { const Q = [line(...l, ...t), line(...r, ...t), line(...r, ...d), line(...l, ...d)], c = judge(Q); if (c.s > best.s) best = { q: Q, ...c }; }
  }
  /* settle each corner on the strongest nearby edge */
  for (const st of [2, 1, .5]) for (let k2 = 0, up = true; up && k2 < 6; k2++) { up = false; for (let i = 0; i < 4; i++) for (const [dx, dy] of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const Q = best.q.map((p, j) => j === i ? [p[0] + dx, p[1] + dy] : p), c = judge(Q); if (c.s > best.s + .002) { best = { q: Q, ...c }; up = true; } } }
  const empty = [0, 1, 2, 3].some(n => hollow(best.q, n));
  return { quad: best.q.map(p => [p[0] / k, p[1] / k]), sure: best.low * Math.max(0, 1 - best.off * 4) * (empty ? .5 : 1) };
}
/* the card, seen straight from the front */
function flatten(cv, quad, w, soft = 0) {
  const h = Math.round(w * CH / CW), qw = Math.hypot(quad[1][0] - quad[0][0], quad[1][1] - quad[0][1]), z = soft ? Math.min(1, soft / qw) : Math.min(1, w * 1.15 / qw);
  const s = z < 1 ? smaller(cv, Math.max(20, Math.round(cv.width * z))) : cv, k = s.width / cv.width, S = s.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, s.width, s.height), sd = S.data, sw = s.width, sh = s.height;
  const out = canvas(w, h), g = out.getContext('2d', { willReadFrequently: true }), O = g.createImageData(w, h), od = O.data, m = homo(quad.map(p => [p[0] * k - .5, p[1] * k - .5]));
  for (let y = 0, o = 0; y < h; y++) { const v = (y + .5) / h; for (let x = 0; x < w; x++, o += 4) {
    const u = (x + .5) / w, n = m[6] * u + m[7] * v + 1; let X = (m[0] * u + m[1] * v + m[2]) / n, Y = (m[3] * u + m[4] * v + m[5]) / n;
    X = X < 0 ? 0 : X > sw - 1.001 ? sw - 1.001 : X; Y = Y < 0 ? 0 : Y > sh - 1.001 ? sh - 1.001 : Y; const a = X | 0, b = Y | 0, fx = X - a, fy = Y - b, i = (b * sw + a) * 4, j = i + sw * 4;
    for (let c = 0; c < 3; c++) od[o + c] = (sd[i + c] * (1 - fx) + sd[i + 4 + c] * fx) * (1 - fy) + (sd[j + c] * (1 - fx) + sd[j + 4 + c] * fx) * fy; od[o + 3] = 255;
  } }
  g.putImageData(O, 0, 0); return out;
}
/* brighten dull photos a little, without changing the colors */
function polish(cv) {
  const g = cv.getContext('2d', { willReadFrequently: true }), I = g.getImageData(0, 0, cv.width, cv.height), d = I.data, H = new Uint32Array(256); let n = 0;
  for (let i = 0; i < d.length; i += 16) { H[(d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8]++; n++; }
  let lo = 0, hi = 255, a = 0; while (lo < 90 && (a += H[lo]) < n * .01) lo++; a = 0; while (hi > 95 && (a += H[hi]) < n * .01) hi--;
  const z = Math.min(1.45 + Math.max(0, 170 - hi) / 75 * .75, 248 / (hi - lo * .8)), b = lo * .8, L = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) L[i] = (i - b) * z;
  for (let i = 0; i < d.length; i += 4) { d[i] = L[d[i]]; d[i + 1] = L[d[i + 1]]; d[i + 2] = L[d[i + 2]]; } g.putImageData(I, 0, 0); return cv;
}

/* ---------- lining a catalog picture up with the photo ---------- */
const FW = 26, FH = 36, FN = FW * FH;
const unit = o => { for (let c = 0; c < 3; c++) { let m = 0, v = 0; for (let i = 0; i < FN; i++) m += o[c * FN + i]; m /= FN; for (let i = 0; i < FN; i++) { const q = o[c * FN + i] -= m; v += q * q; } v = Math.sqrt(v * 3) || 1; for (let i = 0; i < FN; i++) o[c * FN + i] /= v; } return o; };
function lookAt(P, q, o) {
  const m = homo(q), { w, h, d } = P;
  for (let y = 0, i = 0; y < FH; y++) { const v = (y + .5) / FH; for (let x = 0; x < FW; x++, i++) {
    const u = (x + .5) / FW, n = m[6] * u + m[7] * v + 1; let X = (m[0] * u + m[1] * v + m[2]) / n - .5, Y = (m[3] * u + m[4] * v + m[5]) / n - .5; X = X < 0 ? 0 : X > w - 1.01 ? w - 1.01 : X; Y = Y < 0 ? 0 : Y > h - 1.01 ? h - 1.01 : Y;
    const a = X | 0, b = Y | 0, fx = X - a, fy = Y - b, s = (b * w + a) * 4, t = s + w * 4;
    for (let c = 0; c < 3; c++) o[c * FN + i] = (d[s + c] * (1 - fx) + d[s + 4 + c] * fx) * (1 - fy) + (d[t + c] * (1 - fx) + d[t + 4 + c] * fx) * fy;
  } }
  return unit(o);
}
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const refOf = cv => { const P = pixels(cv, FW * 2.2 | 0); return lookAt(P, [[0, 0], [P.w, 0], [P.w, P.h], [0, P.h]], new Float32Array(FN * 3)); };
/* move the corners until the photo fits the catalog picture best */
function align(P, ref, starts) {
  const buf = new Float32Array(FN * 3), rate = q => dot(lookAt(P, q, buf), ref); let best = { v: -1 };
  for (const s of starts) for (const z of [.94, 1, 1.06]) { const q = grow(s, z), v = rate(q); if (v > best.v) best = { v, q }; }
  const wide = Math.hypot(best.q[1][0] - best.q[0][0], best.q[1][1] - best.q[0][1]);
  for (const st of [.05, .025, .012, .006]) for (let turn = 0, up = true; up && turn < 5; turn++) {
    up = false; const e = st * wide, tries = [];
    for (const [a, b] of [[e, 0], [-e, 0], [0, e], [0, -e]]) tries.push(q => q.map(p => [p[0] + a, p[1] + b]));
    tries.push(q => grow(q, 1 + st), q => grow(q, 1 - st));
    for (let i = 0; i < 4; i++) for (const [a, b] of [[e, 0], [-e, 0], [0, e], [0, -e]]) tries.push(q => q.map((p, j) => j === i ? [p[0] + a, p[1] + b] : p));
    for (let i = 0; i < 4; i++) for (const s of [e, -e]) tries.push(q => q.map((p, j) => (j === i || j === (i + 1) % 4) ? (i % 2 ? [p[0] + s, p[1]] : [p[0], p[1] + s]) : p));
    for (const f of tries) { const q = f(best.q), v = rate(q); if (v > best.v + 1e-5) { best = { v, q }; up = true; } }
  }
  return best;
}

/* ---------- only the letters: black on white, without bars, dots and picture parts ---------- */
function letters(src, x, y, w, h, { lo = .016, hi = .062, inv = false, scale = 1, bias = 14 } = {}) {
  const c = strip(src, x, y, w, h, Math.round(src.width * w * scale), inv ? 1 : 0), g = c.getContext('2d', { willReadFrequently: true }), I = g.getImageData(0, 0, c.width, c.height), d = I.data, W = c.width, H = c.height, full = src.height * scale;
  const S = new Float64Array((W + 1) * (H + 1)); for (let j = 0; j < H; j++) { let r = 0; for (let i = 0; i < W; i++) { r += d[(j * W + i) * 4]; S[(j + 1) * (W + 1) + i + 1] = S[j * (W + 1) + i + 1] + r; } }
  const R = Math.round(full * .022), ink = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = Math.max(0, i - R), b = Math.min(W, i + R + 1), e = Math.max(0, j - R), f = Math.min(H, j + R + 1), m = (S[f * (W + 1) + b] - S[e * (W + 1) + b] - S[f * (W + 1) + a] + S[e * (W + 1) + a]) / ((b - a) * (f - e)); ink[j * W + i] = d[(j * W + i) * 4] < m - bias ? 1 : 0; }
  const seen = new Int32Array(W * H), parts = [], st = [];
  for (let p = 0; p < W * H; p++) if (ink[p] && !seen[p]) {
    const id = parts.length + 1; let x0 = W, x1 = 0, y0 = H, y1 = 0, n = 0; st.push(p); seen[p] = id;
    while (st.length) { const q = st.pop(), a = q % W, b = q / W | 0; n++; if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; for (const [u, v] of [[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]]) if (u >= 0 && v >= 0 && u < W && v < H) { const t = v * W + u; if (ink[t] && !seen[t]) { seen[t] = id; st.push(t); } } }
    const hh = (y1 - y0 + 1) / full, ww = (x1 - x0 + 1) / full, edge = y0 === 0 || y1 === H - 1; parts.push({ x0, x1, y0, y1, hh, ww, ok: !edge && hh > lo && hh < hi && ww < hi * 5 && n > (x1 - x0 + 1) * (y1 - y0 + 1) * .12 && n < (x1 - x0 + 1) * (y1 - y0 + 1) * .97 });
  }
  /* small pieces such as i-dots stay if they sit right above or inside the text */
  const good = parts.filter(p => p.ok); for (const p of parts) if (!p.ok && p.hh < lo * 1.1 && p.ww < lo * 1.5 && p.hh > .003 && good.some(q => p.x0 > q.x0 - 4 && p.x1 < q.x1 + 4 && p.y1 > q.y0 - full * .014 && p.y0 < q.y1)) p.ok = 2;
  const out = canvas(W + 40, H + 40), o = out.getContext('2d'), J = o.createImageData(W + 40, H + 40); J.data.fill(255);
  for (let p = 0; p < W * H; p++) if (seen[p] && parts[seen[p] - 1].ok) { const t = (((p / W | 0) + 20) * (W + 40) + p % W + 20) * 4; J.data[t] = J.data[t + 1] = J.data[t + 2] = 0; }
  o.putImageData(J, 0, 0);
  /* soften the hard edges, the reader likes that better */
  const z = canvas(out.width, out.height), q = z.getContext('2d'); q.drawImage(out, 0, 0); q.globalAlpha = .34; q.drawImage(out, 1, 0); q.drawImage(out, 0, 1); q.globalAlpha = 1; return z;
}
