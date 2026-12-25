'use strict';
/* helpers for the retro games */
const R2 = { rnd: (a, b) => a + Math.random() * (b - a), any: L => L[Math.random() * L.length | 0], full: on => { document.body.style.overflow = on ? 'hidden' : ''; if (!on) { R2.paused = false; document.querySelectorAll('.pz').forEach(n => n.remove()); } }, float(el, x, y, t, c = '#fff') { const n = document.createElement('b'); n.className = 'popn'; n.textContent = t; n.style.cssText = `left:${Math.max(8, Math.min(el.clientWidth - 160, x))}px;top:${y}px;color:${c}`; el.append(n); setTimeout(() => n.remove(), 900); } };
/* a name plate that flies in when a new place begins */
R2.banner = (el, t) => { el.querySelector('.bnr')?.remove(); const n = document.createElement('b'); n.className = 'bnr popn2'; n.textContent = t; el.append(n); setTimeout(() => n.remove(), 2000); };
/* how good he is at each game, 0 to 1. The games start a little easier or harder because of it and it moves slowly */
R2.skill = k => { const v = mem.get('skill', {})?.[k]; return typeof v === 'number' && v >= 0 && v <= 1 ? v : .4; };
R2.learn = (k, v) => { const o = mem.get('skill', {}) || {}; o[k] = +(R2.skill(k) * .7 + Math.max(0, Math.min(1, v)) * .3).toFixed(3); mem.set('skill', o); };
/* he left the app in the middle of a run: it waits until he is ready again */
R2.paused = false;
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || R2.paused) return; const L = [['run', () => game.s], ['sk', () => sky.s], ['ru', () => rush.s], ['zn', () => zen.s]].find(([id, s]) => !$(id).hidden && s()?.st === 'run'); if (!L) return;
  R2.paused = true; const n = document.createElement('div'); n.className = 'gw pz'; n.innerHTML = '<h2>Paused</h2><button class="btn or">Go on</button>'; for (const e of ['pointerdown', 'pointerup', 'touchstart']) n.addEventListener(e, x => x.stopPropagation()); n.querySelector('button').onclick = () => { n.innerHTML = '<h2>Ready?</h2>'; setTimeout(() => { n.remove(); R2.paused = false; }, 700); }; $(L[0]).append(n);
});
