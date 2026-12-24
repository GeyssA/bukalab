// Matières répétables peintes à la main : litière de feuilles, arène granitique, feutrage d'herbe, écorces. Couleur, hauteur et relief.
import * as THREE from 'three';
import { TAU, rng, clamp, lerp, smooth } from './util.js';

const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
function pair(S) { const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c.getContext('2d', { willReadFrequently: true }); }; return [mk(), mk()]; }
/** Dessine avec répétition sur les bords. */
const wrap = (S, x, y, R, f) => { for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) if (x + a > -R && x + a < S + R && y + b > -R && y + b < S + R) f(x + a, y + b); };
function shape(c, L, w, kind) { // contour d'un limbe couché le long de +x
  c.beginPath(); c.moveTo(0, 0); if (kind === 'chene') { for (const s of [1, -1]) { for (let i = 1; i <= 6; i++) { const t = (s > 0 ? i : 6 - i) / 6, q = Math.sin(Math.PI * Math.pow(t, .85)) * w * s; c.lineTo(L * (t - .04 * s), q * .93); c.lineTo(L * t, q * 1.1); } } } else { c.bezierCurveTo(L * .3, w * 1.35, L * .75, w * 1.1, L, 0); c.bezierCurveTo(L * .75, -w * 1.1, L * .3, -w * 1.35, 0, 0); } c.closePath();
}
function deadLeaf(c, h, S, r, gen, k = 1) {
  const u = r(), kind = u < .5 ? 'chene' : u < .72 ? 'arbousier' : u < .9 ? 'ciste' : 'lentisque', L = { chene: 74, arbousier: 128, ciste: 74, lentisque: 46 }[kind] * r.range(.75, 1.2) * k, w = L * { chene: .27, arbousier: .19, ciste: .12, lentisque: .2 }[kind], a = r() * TAU, x = r() * S, y = r() * S, hue = r.range(18, 36) - (kind === 'arbousier' && r() < .4 ? 10 : 0), sat = r.range(22, 46), li = [r.range(9, 15), r.range(15, 25), r.range(24, 43)][gen], base = [40, 105, 165][gen] + r.range(-12, 40);
  wrap(S, x, y, L * 1.2, (X, Y) => {
    for (const [ctx, e] of [[c, 0], [h, 1]]) {
      ctx.save(); ctx.translate(X + 3, Y + 5); ctx.rotate(a); shape(ctx, L, w * 1.06, kind); ctx.fillStyle = e ? `rgba(0,0,0,.25)` : 'rgba(8,4,1,.5)'; ctx.fill(); ctx.restore(); ctx.save(); ctx.translate(X, Y); ctx.rotate(a); shape(ctx, L, w, kind);
      if (e) { const g = ctx.createLinearGradient(0, -w, 0, w); g.addColorStop(0, `rgb(${base + 60},0,0)`); g.addColorStop(.5, `rgb(${base},0,0)`); g.addColorStop(1, `rgb(${base + 48},0,0)`); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = `rgb(${base + 40},0,0)`; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-L * .12, 0); ctx.lineTo(L * .95, 0); ctx.stroke(); }
      else { const g = ctx.createLinearGradient(0, -w, L * .4, w); g.addColorStop(0, hsl(hue, sat, li * 1.25)); g.addColorStop(.55, hsl(hue, sat, li)); g.addColorStop(1, hsl(hue - 4, sat, li * .72)); ctx.fillStyle = g; ctx.fill(); ctx.save(); ctx.clip(); for (let i = 0; i < 7; i++) { ctx.fillStyle = hsl(hue - 8, sat, li * r.range(.5, 1.4), .22); ctx.beginPath(); ctx.ellipse(r() * L, (r() - .5) * 2 * w, r.range(2, 9), r.range(2, 6), 0, 0, TAU); ctx.fill(); } ctx.strokeStyle = hsl(hue + 6, sat, Math.min(70, li * 1.55), .55); ctx.lineWidth = 1; for (let i = 1; i < 8; i++) for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(L * i / 8.5, 0); ctx.quadraticCurveTo(L * (i + .7) / 8.5, s * w * .5, L * (i + 1.5) / 8.5, s * w * 1.1); ctx.stroke(); } ctx.restore(); ctx.strokeStyle = hsl(hue + 8, sat, Math.min(74, li * 1.8)); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-L * .12, 0); ctx.lineTo(L * .95, 0); ctx.stroke(); }
      ctx.restore();
    }
  });
}
function litter(S) {
  const [c, h] = pair(S), r = rng(301); c.fillStyle = '#23160c'; c.fillRect(0, 0, S, S); h.fillStyle = 'rgb(14,0,0)'; h.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { const x = r() * S, y = r() * S, s = r.range(1, 4); c.fillStyle = hsl(r.range(18, 34), r.range(20, 45), r.range(5, 24), .8); c.fillRect(x, y, s, s * r.range(.5, 1)); const v = r.range(6, 46); h.fillStyle = `rgb(${v},0,0)`; h.fillRect(x, y, s, s); }
  const f = S / 1024; for (const [n, g] of [[330, 0], [330, 1]]) for (let i = 0; i < n; i++) deadLeaf(c, h, S, r, g, f);
  for (let i = 0; i < 260; i++) { const x = r() * S, y = r() * S, a = r() * TAU, L = r.range(20, 150) * f, w = r.range(1.6, 5) * f, l = r.range(12, 30), v = r.range(110, 190), b = r.range(-.12, .12); wrap(S, x, y, L, (X, Y) => { const go = (ctx, st, ww, o) => { ctx.strokeStyle = st; ctx.lineWidth = ww; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X + o, Y + o); ctx.quadraticCurveTo(X + Math.cos(a + b) * L * .5 + o, Y + Math.sin(a + b) * L * .5 + o, X + Math.cos(a) * L + o, Y + Math.sin(a) * L + o); ctx.stroke(); }; go(c, 'rgba(6,3,1,.55)', w * 1.3, 3); go(c, hsl(26, 24, l), w, 0); go(c, hsl(30, 22, l * 1.6), w * .35, -w * .25); go(h, `rgb(${v},0,0)`, w, 0); go(h, `rgb(${v + 50},0,0)`, w * .4, 0); }); }
  for (let i = 0; i < 270; i++) deadLeaf(c, h, S, r, 2, f); return [c, h];
}
function arene(S) { // arène granitique : quartz, feldspath rosé, mica noir
  const [c, h] = pair(S), r = rng(77); c.fillStyle = '#7a5c40'; c.fillRect(0, 0, S, S); h.fillStyle = 'rgb(30,0,0)'; h.fillRect(0, 0, S, S);
  for (let i = 0; i < 500; i++) { const x = r() * S, y = r() * S, R = r.range(20, 90); wrap(S, x, y, R, (X, Y) => { const g = c.createRadialGradient(X, Y, 0, X, Y, R), l = r() < .5; g.addColorStop(0, l ? 'rgba(160,122,86,.22)' : 'rgba(62,40,24,.24)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(X - R, Y - R, R * 2, R * 2); }); }
  const gc = () => { const u = r(); return u < .42 ? hsl(34, 24, r.range(52, 76)) : u < .66 ? hsl(20, 34, r.range(46, 62)) : u < .8 ? hsl(28, 12, r.range(10, 20)) : hsl(28, 34, r.range(24, 42)); };
  for (let i = 0; i < 26000; i++) { const x = r() * S, y = r() * S, s = r.range(1, 3.6), v = 30 + s * 20 * r.range(.6, 1.3); c.fillStyle = gc(); c.fillRect(x, y, s, s * r.range(.6, 1.1)); h.fillStyle = `rgb(${v},0,0)`; h.fillRect(x, y, s, s); }
  const poly = (k, R, q, sd) => { k.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, d = R * (.78 + .3 * Math.abs(Math.sin(sd * 7 + i * 2.3))); k.lineTo(Math.cos(a) * d, Math.sin(a) * d * q); } k.closePath(); };
  for (let i = 0; i < 900; i++) { const sd = r() * 9, x = r() * S, y = r() * S, R = Math.pow(r(), 3.4) * 17 + 2.4, q = r.range(.6, .95), a = r() * TAU, u = r(), hu = u < .5 ? 26 : 34, sa = r.range(8, 26), l = r.range(26, 52); wrap(S, x, y, R * 1.6, (X, Y) => {
    c.save(); c.translate(X + R * .2, Y + R * .3); c.rotate(a); c.fillStyle = 'rgba(20,11,4,.5)'; poly(c, R * 1.12, q, sd); c.fill(); c.restore(); c.save(); c.translate(X, Y); const g = c.createRadialGradient(-R * .3, -R * .35, R * .1, 0, 0, R * 1.05); g.addColorStop(0, hsl(hu, sa, l * 1.12)); g.addColorStop(.7, hsl(hu, sa, l)); g.addColorStop(1, hsl(hu - 4, sa, l * .55)); c.rotate(a); c.fillStyle = g; poly(c, R, q, sd); c.fill(); c.clip(); for (let k = 0; k < R * 2.4; k++) { c.fillStyle = gc(); c.globalAlpha = .55; const s = r.range(.8, 2.2); c.fillRect((r() - .5) * 2 * R, (r() - .5) * 2 * R, s, s); } c.restore();
    h.save(); h.translate(X, Y); h.rotate(a); const m = h.createRadialGradient(0, 0, 0, 0, 0, R), t = 110 + Math.min(130, R * 9); m.addColorStop(0, `rgb(${t},0,0)`); m.addColorStop(.75, `rgb(${t * .82},0,0)`); m.addColorStop(1, `rgb(${t * .45},0,0)`); h.fillStyle = m; poly(h, R, q, sd); h.fill(); h.restore(); }); }
  return [c, h];
}
function feutre(S) { // herbe couchée, vivante et sèche
  const [c, h] = pair(S), r = rng(9); c.fillStyle = '#352c1a'; c.fillRect(0, 0, S, S); h.fillStyle = 'rgb(10,0,0)'; h.fillRect(0, 0, S, S); const n = 13000;
  for (let i = 0; i < n; i++) { const t = i / n, x = r() * S, y = r() * S, a = r() * TAU, L = r.range(26, 120), w = r.range(1, 3.2), b = r.range(-.32, .32), dry = r() < .45, l = lerp(.5, 1, t) * r.range(.75, 1.12), st = dry ? hsl(r.range(38, 48), r.range(20, 34), 46 * l) : hsl(r.range(72, 92), r.range(22, 36), 34 * l), v = 20 + t * 200; wrap(S, x, y, L, (X, Y) => { for (const [ctx, s, o, ww] of [[c, 'rgba(8,8,2,.4)', 2, w], [c, st, 0, w], [h, `rgb(${v},0,0)`, 0, w]]) { ctx.strokeStyle = s; ctx.lineWidth = ww; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(X + o, Y + o); ctx.quadraticCurveTo(X + Math.cos(a) * L * .5 + o, Y + Math.sin(a) * L * .5 + o, X + Math.cos(a + b) * L + o, Y + Math.sin(a + b) * L + o); ctx.stroke(); } }); }
  return [c, h];
}
const dataTex = (d, w, h, srgb) => { const t = new THREE.DataTexture(d, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
/** Trois sols : couleur + hauteur (alpha), et leurs reliefs réunis en deux textures. */
export function ground(S = 1024) {
  const L = [litter(S), arene(S), feutre(S)].map(([c, h]) => { const d = new Uint8Array(c.getImageData(0, 0, S, S).data.buffer), H = h.getImageData(0, 0, S, S).data, A = new Float32Array(S * S); for (let i = 0; i < S * S; i++) { d[i * 4 + 3] = H[i * 4]; A[i] = H[i * 4]; } return { d, A }; }), nr = (A, k) => { const o = new Uint8ClampedArray(S * S * 2); for (let y = 0; y < S; y++) { const w = y * S, n = (y + 1 === S ? 0 : y + 1) * S, p = (y ? y - 1 : S - 1) * S; for (let x = 0; x < S; x++) { const e = x + 1 === S ? 0 : x + 1, f = x ? x - 1 : S - 1, j = (w + x) * 2; o[j] = 127.5 - (A[w + e] - A[w + f]) * k; o[j + 1] = 127.5 - (A[n + x] - A[p + x]) * k; } } return o; }, N = [nr(L[0].A, .75), nr(L[1].A, .85), nr(L[2].A, .5)], a = new Uint8Array(S * S * 4), b = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) { a[i * 4] = N[0][i * 2]; a[i * 4 + 1] = N[0][i * 2 + 1]; a[i * 4 + 2] = N[1][i * 2]; a[i * 4 + 3] = N[1][i * 2 + 1]; b[i * 4] = N[2][i * 2]; b[i * 4 + 1] = N[2][i * 2 + 1]; b[i * 4 + 2] = 128; b[i * 4 + 3] = 255; }
  return { lit: dataTex(L[0].d, S, S, true), sol: dataTex(L[1].d, S, S, true), feu: dataTex(L[2].d, S, S, true), n1: dataTex(a, S, S), n2: dataTex(b, S, S) };
}
/** Écorces : R liège crevassé, V écorce fibreuse, B lichens, A grain fin. Répétables dans les deux sens. */
export function bark(w = 512, h = 512) {
  const T = 64, r = rng(55), P = Float32Array.from({ length: T * T }, () => r()), n = (x, y, px, py) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), g = (p, q) => P[(((q % py) + py) % py * 7 % T) * T + (((p % px) + px) % px * 13 + (((q % py) + py) % py)) % T]; return lerp(lerp(g(i, j), g(i + 1, j), u), lerp(g(i, j + 1), g(i + 1, j + 1), u), v); };
  const d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h, wx = (n(u * 6, v * 5, 6, 5) - .5) * .09, q = u + wx, r1 = 1 - Math.abs(2 * n(q * 9, v * 4, 9, 4) - 1), r2 = 1 - Math.abs(2 * n(q * 19, v * 9 + 3, 19, 9) - 1), fine = n(u * 60, v * 46, 60, 46), f1 = 1 - Math.pow(r1, 5), f2 = 1 - Math.pow(r2, 7) * .6, k = (y * w + x) * 4;
    d[k] = clamp(f1 * f2 * .86 + fine * .16) * 255; const s1 = n(q * 24, v * 3, 24, 3), s2 = n(q * 52, v * 6, 52, 6); d[k + 1] = clamp(s1 * .55 + s2 * .3 + fine * .2) * 255; d[k + 2] = clamp((n(u * 9, v * 9, 9, 9) * .6 + n(u * 22, v * 22, 22, 22) * .4 - .42) * 4) * 255; d[k + 3] = (fine * .6 + n(u * 50, v * 50 + 9, 50, 50) * .4) * 255;
  } return dataTex(d, w, h);
}
/** Feuille morte en volume : contour ovale, bords relevés, pointe qui rebique. */
export function leafGeo() {
  const P = [], N = [], L = [], I = [], nx = 6, nz = 4; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const t = i / nx, u = j / nz * 2 - 1, w = .21 * Math.pow(Math.sin(Math.PI * clamp(.04 + t * .93)), .7); P.push(t - .5, .16 * u * u * w * 3 + .1 * (t - .5) ** 2 * 1.6, u * w); N.push(-(t - .5) * .4, 1, -u * .8); L.push(u, t); if (i < nx && j < nz) { const k = i * (nz + 1) + j; I.push(k, k + 1, k + nz + 1, k + 1, k + nz + 2, k + nz + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(L, 2)); g.setIndex(I); return g;
}

/** Granite de Corse : quartz gris, feldspath rosé, paillettes de mica noir ; hauteur en alpha. */
export function granite(S = 512) {
  const [c, h] = pair(S), r = rng(808); c.fillStyle = '#8d8378'; c.fillRect(0, 0, S, S); h.fillStyle = 'rgb(120,0,0)'; h.fillRect(0, 0, S, S);
  for (let i = 0; i < 5200; i++) { const u = r(), x = r() * S, y = r() * S, R = u < .34 ? r.range(5, 13) : u < .74 ? r.range(4, 10) : r.range(1.6, 5), a = r() * TAU, n = 5 + Math.floor(r() * 3), q = r.range(.55, 1), sd = r() * 9, col = u < .34 ? hsl(r.range(20, 30), r.range(10, 20), r.range(50, 62)) : u < .74 ? hsl(r.range(30, 44), r.range(3, 10), r.range(48, 68)) : hsl(30, 8, r.range(20, 34)), v = u < .34 ? r.range(120, 190) : u < .74 ? r.range(130, 230) : r.range(30, 90);
    wrap(S, x, y, R * 1.3, (X, Y) => { for (const [k, f] of [[c, col], [h, `rgb(${v},0,0)`]]) { k.fillStyle = f; k.beginPath(); for (let j = 0; j < n; j++) { const b = a + j / n * TAU, d = R * (.7 + .4 * Math.abs(Math.sin(sd + j * 2.1))); k.lineTo(X + Math.cos(b) * d, Y + Math.sin(b) * d * q); } k.closePath(); k.fill(); } }); }
  const d = new Uint8Array(c.getImageData(0, 0, S, S).data.buffer), H = h.getImageData(0, 0, S, S).data; for (let i = 0; i < S * S; i++) d[i * 4 + 3] = H[i * 4]; return dataTex(d, S, S, true);
}
