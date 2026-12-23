'use strict';
/* helpers for the retro games */
const R2 = { rnd: (a, b) => a + Math.random() * (b - a), any: L => L[Math.random() * L.length | 0], full: on => { document.body.style.overflow = on ? 'hidden' : ''; }, float(el, x, y, t, c = '#fff') { const n = document.createElement('b'); n.className = 'popn'; n.textContent = t; n.style.cssText = `left:${Math.max(8, Math.min(el.clientWidth - 160, x))}px;top:${y}px;color:${c}`; el.append(n); setTimeout(() => n.remove(), 900); } };
/* a name plate that flies in when a new place begins */
R2.banner = (el, t) => { el.querySelector('.bnr')?.remove(); const n = document.createElement('b'); n.className = 'bnr popn2'; n.textContent = t; el.append(n); setTimeout(() => n.remove(), 2000); };
