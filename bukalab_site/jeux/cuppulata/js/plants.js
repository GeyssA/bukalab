// Le maquis : textures de feuillage peintes, houppiers, herbes, fleurs, litière, sol, ruisseau, rochers.
import * as THREE from 'three';
import { TAU, rng, clamp, lerp, smooth, noise3 } from './util.js';
import { mesh } from './sdf.js';
import * as W from './world.js';
import { flock, meadow, shadowOnly } from './cull.js';
import { ground as soils, bark, granite, leafGeo } from './matieres.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const U = {
  uT: { value: 0 }, uFr: { value: 0 }, uLit: { value: null }, uSol: { value: null }, uFeu: { value: null }, uN1: { value: null }, uN2: { value: null }, uBark: { value: null }, uGra: { value: null }, uCtn: { value: V3(0, 0, 0) }, uDry: { value: .1 }, uStalk: { value: 1 }, uWind: { value: .5 }, uCam: { value: V3(0, 0, 0) }, uPl: { value: V3(0, 0, 0) }, uCtr: { value: V3(0, 0, 0) }, uSunD: { value: V3(0, 1, 0) }, uSunC: { value: new THREE.Color(1, 1, 1) }, uSkyC: { value: new THREE.Color(.5, .7, 1) },
  uTh: { value: 0 }, uAir: { value: 20 }, uSunK: { value: 20 }, uBurn: { value: W.burnTex }, uMap: { value: W.mapTex }, uHt: { value: W.heightTex }, uNoise: { value: null }, uExt: { value: W.EXT }, uGrassA: { value: new THREE.Color() }, uGrassB: { value: new THREE.Color() }, uGreen: { value: new THREE.Color() }, uWet: { value: 0 }, uGrassH: { value: 1 }, uBloom: { value: 1 }, uLeafT: { value: new THREE.Color(1, 1, 1) }, uTrans: { value: 1 }, uMound: { value: new THREE.Vector4(0, 0, 0, 0) },
};

// ---------- textures ----------
const HD = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches ? 2 : 4; let RELIEF = false; // points par unité de dessin ; relief des feuilles peint en même temps
function flip(x, W, H, bleed) { // retourne l'image et étend la couleur moyenne sous le transparent, pour des bords propres de loin
  const d = new Int32Array(x.getImageData(0, 0, W, H).data.buffer), o = new Int32Array(d.length); if (!bleed) { for (let y = 0; y < H; y++) o.set(d.subarray(y * W, y * W + W), (H - 1 - y) * W); return new Uint8Array(o.buffer); }
  let r = 0, g = 0, b = 0, n = 1; for (let i = 0; i < d.length; i += 5) { const c = d[i]; if ((c >> 24 & 255) > 200) { r += c & 255; g += c >> 8 & 255; b += c >> 16 & 255; n++; } } const avg = (b / n * .8) << 16 | (g / n * .8) << 8 | (r / n * .8);
  for (let y = 0; y < H; y++) { let q = y * W, t = (H - 1 - y) * W; for (let i = 0; i < W; i++, q++, t++) { const c = d[q]; o[t] = (c >> 24 & 255) > 60 ? c : (c & 0xff000000) | avg; } } return new Uint8Array(o.buffer);
}
function tex(size, draw) {
  const cv = k => { const c = document.createElement('canvas'); c.width = c.height = size * k; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(k, k); return x; }, x = cv(HD); if (RELIEF) { x.n = cv(HD / 2); x.n.fillStyle = 'rgb(128,128,255)'; x.n.fillRect(0, 0, size, size); } draw(x, size);
  const mk = (q, k, srgb) => { const T = new THREE.DataTexture(flip(q, size * k, size * k, srgb), size * k, size * k); if (srgb) T.colorSpace = THREE.SRGBColorSpace; T.generateMipmaps = true; T.minFilter = THREE.LinearMipmapLinearFilter; T.magFilter = THREE.LinearFilter; T.anisotropy = 8; T.needsUpdate = true; return T; }, T = mk(x, HD, true); T.userData = { cv: x.canvas, n: x.n && mk(x.n, HD / 2, false) }; return T;
}
const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;
function leaf(x, px, py, a, L, w, h, s, l, o = {}) { // limbe en deux moitiés, nervure, dents
  const m = o.m ?? .45; if (h > 60 && h < 120) { h -= 13; s *= .74; l *= 1.04; }
  const side = (c, k) => { c.beginPath(); c.moveTo(0, 0); if (o.teeth) { const n = 9; for (let i = 1; i <= n; i++) { const t = i / n, q = Math.sin(Math.PI * Math.pow(t, .8)) * w * k; c.lineTo(L * (t - .05), q * 1.08); c.lineTo(L * (t - .02), q * .93); } } else c.bezierCurveTo(L * m * .6, w * k * 1.25, L * (m + .35), w * k * 1.05, L, 0); c.lineTo(0, 0); c.closePath(); }, G = (h, s, l, k) => { const g = x.createLinearGradient(0, 0, L, w * k); g.addColorStop(0, hsl(h - 3, s, l * .8)); g.addColorStop(.45, hsl(h, s, l)); g.addColorStop(1, hsl(h + 5, s * .92, l * 1.18)); return g; };
  x.save(); x.translate(px, py); x.rotate(a); side(x, 1); x.fillStyle = G(h, s, l, 1); x.fill(); side(x, -1); x.fillStyle = G(h + 4, s * .95, l * 1.2, -1); x.fill();
  if (w > 3.4) { x.strokeStyle = hsl(h + 6, s * .8, Math.min(l * 1.5, 78)); x.globalAlpha = .5; x.lineWidth = .35; const n = 7; for (let i = 1; i < n; i++) for (const k of [1, -1]) { const t = i / n * .86, q = Math.sin(Math.PI * Math.pow(t + .08, .8)) * w * k; x.beginPath(); x.moveTo(L * t, 0); x.quadraticCurveTo(L * (t + .05), q * .55, L * (t + .12), q * .92); x.stroke(); } x.globalAlpha = 1; if (R() < .16) { x.fillStyle = hsl(34, 38, 26); x.globalAlpha = .6; x.beginPath(); x.ellipse(L * r(.3, .8), w * r(-.4, .4), r(.6, 1.7), r(.5, 1.2), 0, 0, TAU); x.fill(); x.globalAlpha = 1; } }
  x.strokeStyle = hsl(h + 8, s * .7, Math.min(l * 1.65, 82)); x.lineWidth = Math.max(.45, w * .1); x.beginPath(); x.moveTo(-L * .08, 0); x.lineTo(L * .94, 0); x.stroke(); x.restore();
  if (x.n) { const N = x.n, q = r(-.4, .4), ca = Math.cos(a), sa = Math.sin(a); N.save(); N.translate(px, py); N.rotate(a); for (const k of [1, -1]) { const tx = sa * k * .5 + ca * q, ty = -ca * k * .5 + sa * q, l2 = Math.hypot(tx, ty, 1); N.fillStyle = `rgb(${127.5 + 127 * tx / l2},${127.5 - 127 * ty / l2},${127.5 + 127 / l2})`; side(N, k); N.fill(); } N.restore(); }
}
const stem = (x, pts, w, c) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(...pts[0]); x.quadraticCurveTo(...pts[1], ...pts[2]); x.stroke(); };
const R = rng(99), r = (a, b) => R.range(a, b);
function twig(x, S, n, fn, col = '#6b4a2e') { // n rameaux en éventail depuis le bas
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (n > 1 ? (i / (n - 1) - .5) * 1.9 : 0) + r(-.12, .12), L = S * r(.62, .82) * (1 - .18 * Math.abs(a + Math.PI / 2)), bx = S / 2, by = S * .97, ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L, mx = (bx + ex) / 2 + r(-S, S) * .06, my = (by + ey) / 2 + r(-S, S) * .04;
    stem(x, [[bx, by], [mx, my], [ex, ey]], S * .011, col);
    fn(t => [(1 - t) ** 2 * bx + 2 * t * (1 - t) * mx + t * t * ex, (1 - t) ** 2 * by + 2 * t * (1 - t) * my + t * t * ey, Math.atan2((1 - t) * (my - by) + t * (ey - my), (1 - t) * (mx - bx) + t * (ex - mx))], i);
  }
}
const TX = {
  arbousier: () => tex(256, (x, S) => twig(x, S, 3, at => { for (let k = 0; k < 11; k++) { const t = .22 + k * .078, p = at(Math.min(t, 1)), s = k % 2 ? 1 : -1; leaf(x, p[0], p[1], p[2] + s * r(.5, 1) * (1 - t * .35), S * r(.2, .26), S * .048, r(88, 104), r(38, 50), r(20, 31), { teeth: 1 }); } const p = at(1); leaf(x, p[0], p[1], p[2], S * .2, S * .042, 82, 52, 36, { teeth: 1 }); }, '#8a4a32')),
  bruyere: () => tex(256, (x, S) => twig(x, S, 6, at => { for (let k = 0; k < 34; k++) { const p = at(Math.min(.15 + k * .025, 1)); for (const s of [-1, 1]) leaf(x, p[0], p[1], p[2] + s * r(.5, .95), S * r(.055, .085), S * .0085, r(82, 100), r(30, 42), r(25, 39)); } })),
  lentisque: () => tex(256, (x, S) => twig(x, S, 5, at => { for (let k = 0; k < 8; k++) { const p = at(.26 + k * .1); for (const s of [-1, 1]) leaf(x, p[0], p[1], p[2] + s * r(.85, 1.15), S * r(.12, .15), S * .027, r(90, 104), r(34, 46), r(22, 33)); } }, '#7d4a35')),
  myrte: () => tex(256, (x, S) => twig(x, S, 5, at => { for (let k = 0; k < 12; k++) { const p = at(.2 + k * .07); for (const s of [-1, 1]) leaf(x, p[0], p[1], p[2] + s * r(.6, .95), S * r(.09, .125), S * .021, r(94, 110), r(38, 48), r(20, 32), { m: .3 }); } })),
  ciste: () => tex(256, (x, S) => twig(x, S, 5, at => { for (let k = 0; k < 9; k++) { const p = at(.24 + k * .09); for (const s of [-1, 1]) leaf(x, p[0], p[1], p[2] + s * r(.5, .85), S * r(.15, .2), S * .019, r(80, 94), r(30, 42), r(28, 40)); } })),
  ronce: () => tex(256, (x, S) => twig(x, S, 3, at => { for (let k = 0; k < 6; k++) { const p = at(.28 + k * .14), s = k % 2 ? 1 : -1, a = p[2] + s * .9, red = R() < .16; for (const q of [-.85, 0, .85]) leaf(x, p[0] + Math.cos(a) * S * .05, p[1] + Math.sin(a) * S * .05, a + q, S * r(.14, .19), S * .06, red ? 18 : r(90, 106), r(38, 50), r(22, 33), { teeth: 1, m: .5 }); } }, '#7a3f3a')),
  liege: () => tex(256, (x, S) => twig(x, S, 6, at => { for (let k = 0; k < 10; k++) { const p = at(.2 + k * .085), s = k % 2 ? 1 : -1; leaf(x, p[0], p[1], p[2] + s * r(.5, 1.1), S * r(.1, .14), S * .03, r(84, 98), r(20, 32), r(27, 40), { m: .5 }); } })),
  cretois: () => tex(256, (x, S) => twig(x, S, 5, at => { for (let k = 0; k < 7; k++) { const p = at(.26 + k * .12); for (const s of [-1, 1]) leaf(x, p[0], p[1], p[2] + s * r(.6, 1), S * r(.12, .155), S * .036, r(84, 100), r(22, 32), r(32, 44), { m: .5, teeth: 1 }); } }, '#7d5a44')),
  filaire: () => tex(256, (x, S) => twig(x, S, 6, at => { for (let k = 0; k < 11; k++) { const p = at(.2 + k * .08); for (const s of [-1, 1]) leaf(x, p[0], p[1], p[2] + s * r(.45, .75), S * r(.13, .17), S * .0135, r(98, 112), r(24, 34), r(21, 32)); } }, '#8a7a66')),
  calicotome: () => tex(256, (x, S) => twig(x, S, 7, at => { for (let k = 0; k < 9; k++) { const p = at(.2 + k * .09), s = k % 2 ? 1 : -1, a = p[2] + s * r(.7, 1); x.strokeStyle = '#8d9a5a'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0] + Math.cos(a) * S * .11, p[1] + Math.sin(a) * S * .11); x.stroke(); for (const q of [-.8, 0, .8]) leaf(x, p[0], p[1], p[2] - s * .9 + q, S * r(.055, .075), S * .016, r(92, 106), r(30, 42), r(30, 42), { m: .6 }); } }, '#76834a')),
  genet: () => tex(256, (x, S) => twig(x, S, 9, at => { for (let k = 0; k < 14; k++) { const p = at(.16 + k * .06), s = k % 2 ? 1 : -1, a = p[2] + s * r(.4, .9); x.strokeStyle = hsl(r(78, 92), 28, r(30, 44)); x.lineWidth = 2.2; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0] + Math.cos(a) * S * .08, p[1] + Math.sin(a) * S * .08); x.stroke(); leaf(x, p[0], p[1], a + s * .5, S * .045, S * .01, r(90, 104), 30, r(32, 44)); } }, '#6d7a3c')),
  lavande: () => tex(256, (x, S) => twig(x, S, 7, at => { for (let k = 0; k < 11; k++) { const p = at(.14 + k * .08); for (const s of [-1, 1]) leaf(x, p[0], p[1], p[2] + s * r(.3, .7), S * r(.1, .14), S * .0115, r(122, 140), r(9, 16), r(42, 56)); } }, '#8b8168')),
  immortelle: () => tex(256, (x, S) => twig(x, S, 8, at => { for (let k = 0; k < 12; k++) { const p = at(.1 + k * .08), s = k % 2 ? 1 : -1; leaf(x, p[0], p[1], p[2] + s * r(.3, .8), S * r(.1, .15), S * .0085, r(124, 150), r(7, 13), r(54, 68)); } }, '#a59a80')),
};
const petal = (x, px, py, n, L, w, c, heart, hr) => { for (let i = 0; i < n; i++) { x.save(); x.translate(px, py); x.rotate(i / n * TAU + r(-.1, .1)); x.fillStyle = c(i); x.beginPath(); x.ellipse(L * .55, 0, L * .55, w, 0, 0, TAU); x.fill(); x.restore(); } x.fillStyle = heart; x.beginPath(); x.arc(px, py, hr, 0, TAU); x.fill(); };
const pois = (x, a, b, s, h) => { x.save(); x.translate(a, b); x.rotate(r(-1, 1)); const l = r(47, 55), G = (a, b, q, l0, l1) => { const g = x.createRadialGradient(a, b, q * .1, a, b, q); g.addColorStop(0, hsl(h, 90, l0)); g.addColorStop(1, hsl(h - 5, 92, l1)); return g; }; x.scale(r(.6, 1), 1); x.fillStyle = 'rgba(70,50,0,.3)'; x.beginPath(); x.ellipse(s * .06, -s * .38, s * .74, s * .62, 0, 0, TAU); x.fill(); x.fillStyle = G(0, -s * .1, s * 1.1, l * .74, l * 1.08); x.beginPath(); x.moveTo(0, s * .12); x.bezierCurveTo(-s * .9, -s * .1, -s * .75, -s * 1.1, 0, -s * .94); x.bezierCurveTo(s * .75, -s * 1.1, s * .9, -s * .1, 0, s * .12); x.fill(); x.strokeStyle = hsl(h - 14, 80, 34); x.globalAlpha = .4; x.lineWidth = s * .03; for (let i = -2; i < 3; i++) { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(i * s * .1, -s * .4, i * s * .2, -s * .74); x.stroke(); } x.globalAlpha = 1; for (const k of [-1, 1]) { x.fillStyle = G(k * s * .1, s * .15, s * .8, l * 1.02, l * .78); x.beginPath(); x.moveTo(0, -s * .02); x.bezierCurveTo(k * s * .62, -s * .05, k * s * .56, s * .75, k * s * .08, s * .92); x.closePath(); x.fill(); } x.fillStyle = hsl(h - 5, 88, l * .66); x.beginPath(); x.ellipse(0, s * .5, s * .1, s * .42, 0, 0, TAU); x.fill(); x.restore(); };
// floraison ou fructification montrée chaque mois
const BLOOM = { arbousier: { novembre: 'arbousier' }, bruyere: { mars: 'bruyere' }, ciste: { mai: 'ciste', juin: 'ciste' }, cretois: { mai: 'cretois', juin: 'cretois' }, myrte: { juin: 'myrte', juillet: 'myrte', novembre: 'myrteB' }, lentisque: { septembre: 'lentisqueB', novembre: 'lentisqueB' }, calicotome: { mai: 'calicotome' }, genet: { mai: 'genet' }, lavande: { mai: 'lavande', juin: 'lavande' }, immortelle: { juin: 'immortelle', juillet: 'immortelle' }, ronce: { juin: 'ronceF', juillet: 'ronceF', aout: 'ronce', septembre: 'ronce' } };
export const HERBIER = { feuille: {}, fleur: {} };
/** Corolle de ciste, de ronce ou de myrte : pétales chiffonnés qui se recouvrent, étamines en houppe, vue de trois quarts. */
function corolle(x, px, py, R, h, s, l, o = {}) {
  const n = o.n || 5, w = o.w || .62; x.save(); x.translate(px, py); x.rotate(r(0, TAU)); x.scale(1, r(.62, .96)); x.rotate(r(0, TAU));
  for (let k = 0; k < n; k++) { x.save(); x.rotate(k / n * TAU + r(-.06, .06)); const L = R * r(.93, 1.05), W = L * w, hh = h + r(-3, 3), path = () => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * .25, -W * .5, L * .55, -W * 1.05, L * .9, -W * .62); for (let i = 0; i <= 5; i++) x.lineTo(L * (.97 + (i % 2 ? .035 : -.02)), W * (-.5 + i * .2)); x.bezierCurveTo(L * .55, W * 1.05, L * .25, W * .5, 0, 0); x.closePath(); };
    path(); x.fillStyle = 'rgba(40,30,20,.28)'; x.save(); x.translate(R * .03, R * .05); x.fill(); x.restore(); const g = x.createLinearGradient(0, -W, 0, W); g.addColorStop(0, hsl(hh, s, l * .82)); g.addColorStop(.35, hsl(hh, s, l)); g.addColorStop(.7, hsl(hh, s, l * .95)); g.addColorStop(1, hsl(hh, s, l * .78)); path(); x.fillStyle = g; x.fill(); x.save(); path(); x.clip();
    for (let i = 0; i < 16; i++) { const u = (i / 15 - .5) * 1.7, a = x.globalAlpha; x.globalAlpha = r(.1, .3); x.strokeStyle = i % 3 ? hsl(hh, s * 1.1, l * .66) : hsl(hh, s * .6, Math.min(99, l * 1.12)); x.lineWidth = R * r(.012, .04); x.beginPath(); x.moveTo(L * .1, W * u * .12); x.bezierCurveTo(L * .4, W * u * .7 + r(-1, 1) * R * .03, L * .7, W * u + r(-1, 1) * R * .05, L, W * u * .95); x.stroke(); x.globalAlpha = a; }
    const c = x.createRadialGradient(0, 0, 0, 0, 0, R * .55); c.addColorStop(0, o.eye || hsl(56, 70, 72)); c.addColorStop(1, 'rgba(255,255,255,0)'); x.globalAlpha = .75; x.fillStyle = c; x.fillRect(0, -W, L, W * 2); x.restore(); x.restore(); }
  const m = o.st ?? 46, q = o.sr || .34; for (let i = 0; i < m; i++) { const a = i * 2.4, d = R * q * Math.sqrt(i / m), ex = Math.cos(a) * d, ey = Math.sin(a) * d; x.strokeStyle = o.fil || hsl(50, 70, 62); x.lineWidth = R * .02; x.globalAlpha = .7; x.beginPath(); x.moveTo(ex * .3, ey * .3); x.lineTo(ex, ey); x.stroke(); x.globalAlpha = 1; x.fillStyle = hsl(r(40, 48), r(80, 95), r(38, 60)); x.beginPath(); x.ellipse(ex, ey, R * .045, R * .032, a, 0, TAU); x.fill(); }
  x.fillStyle = hsl(70, 40, 58); x.beginPath(); x.arc(0, 0, R * .06, 0, TAU); x.fill(); x.restore();
}
const bouton = (x, a, b, q, h, s, l) => { const g = x.createRadialGradient(a - q * .3, b - q * .4, q * .1, a, b, q * 1.2); g.addColorStop(0, hsl(h, s, l * 1.25)); g.addColorStop(1, hsl(h, s, l * .6)); x.fillStyle = g; x.beginPath(); x.ellipse(a, b, q * .72, q, r(-.4, .4), 0, TAU); x.fill(); };
const BL = { // floraisons et fruits
  arbousier: () => tex(256, (x, S) => twig(x, S, 3, at => { for (let k = 0; k < 4; k++) { const p = at(.45 + k * .15), q = S * r(.035, .05), cx = p[0] + r(-12, 12), cy = p[1] + r(0, 14), h = r(4, 34), g = x.createRadialGradient(cx - q * .3, cy - q * .3, 1, cx, cy, q); g.addColorStop(0, hsl(h + 10, 92, 62)); g.addColorStop(1, hsl(h, 88, 36)); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, q, 0, TAU); x.fill(); } const e = at(1); for (let k = 0; k < 13; k++) { x.fillStyle = hsl(r(60, 95), r(18, 40), r(84, 94)); x.beginPath(); x.ellipse(e[0] + r(-22, 22), e[1] + r(2, 30), 4.4, 6, 0, 0, TAU); x.fill(); } }, 'rgba(138,74,50,.9)')), // l'arbousier porte en même temps les fruits de l'an passé et les fleurs
  bruyere: () => tex(256, (x, S) => twig(x, S, 6, at => { for (let k = 0; k < 46; k++) { const p = at(Math.min(.4 + k * .013, 1)); x.fillStyle = hsl(r(20, 50), r(20, 45), r(84, 96)); x.beginPath(); x.ellipse(p[0] + r(-9, 9), p[1] + r(-7, 7), 3.4, 4.4, r(0, 3), 0, TAU); x.fill(); } })),
  myrte: () => tex(256, (x, S) => twig(x, S, 4, at => { for (let k = 0; k < 4; k++) { const p = at(.45 + k * .17), a = p[0] + r(-9, 9), b = p[1] + r(-6, 6); k === 3 ? bouton(x, a, b, 4, 52, 30, 82) : corolle(x, a, b, 13, 50, 30, 95, { w: .55, st: 70, sr: .78, fil: '#fffbe9', eye: hsl(70, 40, 84) }); } }, 'rgba(107,74,46,.9)')),
  ciste: () => tex(256, (x, S) => twig(x, S, 4, at => { for (let k = 0; k < 5; k++) { const p = at(.62 + k * .09), a = p[0] + r(-15, 15), b = p[1] + r(-9, 9); stem(x, [[p[0], p[1] + 8], [a, b + 5], [a, b]], 1, '#6f7a3c'); k === 1 || k === 3 ? bouton(x, a, b, 4.4, 66, 34, 40) : corolle(x, a, b, 14.5, 50, 22, 94); } }, 'rgba(95,100,50,.9)')), // ciste de Montpellier : blanc, petit, en cymes
  cretois: () => tex(256, (x, S) => twig(x, S, 3, at => { const p = at(.84), q = at(.6); bouton(x, q[0] + r(-10, 10), q[1], 6, 40, 26, 44); corolle(x, p[0], p[1], 25, 322, 52, 70, { w: .7, st: 90, sr: .3 }); }, 'rgba(95,100,50,.9)')), // ciste de Crète : rose, froissé
  calicotome: () => tex(256, (x, S) => twig(x, S, 5, at => { for (let k = 0; k < 9; k++) { const p = at(.36 + k * .075); pois(x, p[0] + r(-8, 8), p[1] + r(-8, 8), r(9, 12), 49); } }, 'rgba(118,131,74,.9)')),
  genet: () => tex(256, (x, S) => twig(x, S, 6, at => { for (let k = 0; k < 9; k++) { const p = at(.34 + k * .08); pois(x, p[0] + r(-7, 7), p[1] + r(-7, 7), r(7, 9.5), 52); } }, 'rgba(109,122,60,.9)')),
  lavande: () => tex(256, (x, S) => { for (let i = 0; i < 5; i++) { const a = S * (.12 + i * .19), b = S * r(.16, .4), h = S * .2; stem(x, [[a + (S / 2 - a) * .25, S], [a, S * .8], [a, b + h]], 3.2, '#7d8a66'); for (let k = 0; k < 46; k++) { x.fillStyle = hsl(r(272, 292), r(32, 48), r(20, 40)); x.beginPath(); x.ellipse(a + r(-9, 9), b + r(0, h), 5, 4, 0, 0, TAU); x.fill(); } for (const s of [-.55, -.15, .3, .62]) leaf(x, a + s * 8, b + 4, -Math.PI / 2 + s, S * r(.11, .14), S * .022, r(286, 296), 44, r(52, 62)); } }),
  immortelle: () => tex(256, (x, S) => { for (let i = 0; i < 5; i++) { const a = S * (.13 + i * .185), b = S * r(.14, .34); stem(x, [[a + (S / 2 - a) * .3, S], [a, S * .75], [a, b + 12]], 2.6, '#b5ab8d'); for (let k = 0; k < 26; k++) { const px = a + r(-21, 21), py = b + r(-9, 9) + Math.abs(px - a) * .25; stem(x, [[a, b + 34], [a, b + 20], [px, py]], 1, '#b5ab8d'); x.fillStyle = hsl(r(44, 52), r(78, 92), r(44, 58)); x.beginPath(); x.ellipse(px, py, 4.6, 5.8, 0, 0, TAU); x.fill(); } } }),
  ronceF: () => tex(256, (x, S) => twig(x, S, 3, at => { for (let k = 0; k < 6; k++) { const p = at(.45 + k * .1), a = p[0] + r(-15, 15), b = p[1] + r(-8, 8); stem(x, [[p[0], p[1] + 5], [(p[0] + a) / 2, p[1]], [a, b]], 1, '#7a4a3a'); k % 3 === 1 ? bouton(x, a, b, 3.6, 340, 30, 62) : corolle(x, a, b, 11, 336, 46, 88, { w: .46, eye: hsl(80, 40, 80), fil: hsl(340, 30, 86), sr: .52 }); } }, 'rgba(122,63,58,.8)')),
  myrteB: () => tex(256, (x, S) => twig(x, S, 4, at => { for (let k = 0; k < 4; k++) { const p = at(.4 + k * .18), a = p[0] + r(-12, 12), b = p[1] + r(4, 14); stem(x, [[p[0], p[1]], [a, p[1]], [a, b]], 1.6, '#6b4a2e'); x.fillStyle = hsl(232, 34, r(14, 22)); x.beginPath(); x.ellipse(a, b + 7, 7, 9, 0, 0, TAU); x.fill(); x.fillStyle = hsl(228, 24, 40); x.beginPath(); x.ellipse(a - 2, b + 3, 2, 3, 0, 0, TAU); x.fill(); } }, 'rgba(107,74,46,.9)')),
  lentisqueB: () => tex(256, (x, S) => twig(x, S, 4, at => { for (let k = 0; k < 26; k++) { const p = at(Math.min(.35 + k * .026, 1)), red = r(0, 1) < .6; x.fillStyle = red ? hsl(r(352, 366), 68, r(32, 46)) : hsl(340, 22, r(9, 15)); x.beginPath(); x.arc(p[0] + r(-13, 13), p[1] + r(-8, 8), r(3.6, 4.8), 0, TAU); x.fill(); } }, 'rgba(125,74,53,.9)')),
  ronce: () => tex(256, (x, S) => twig(x, S, 3, at => { const p = at(.8); for (let k = 0; k < 11; k++) { x.fillStyle = hsl(r(285, 330), 45, r(12, 24)); x.beginPath(); x.arc(p[0] + r(-10, 10), p[1] + r(-11, 11), 5.5, 0, TAU); x.fill(); } })),
};
// les fleurs des pelouses et des sous-bois sont modelées dans fleurs.js
export function florules(plants, n) { plants.fleurs.season(n, plants.noise, U.uBloom.value); for (const sp in plants.bloom) { const B = plants.bloom[sp], k = BLOOM[sp]?.[n]; B.l.forEach(m => { m.visible = !!k; }); if (k) B.m.map = B.t[k]; } }
function noiseTex() { // bruit répétable : R nuages, G grain, B cellules
  const N = 256, d = new Uint8Array(N * N * 4), h = (i, j, n, s) => { i = ((i % n) + n) % n; j = ((j % n) + n) % n; const q = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return q - Math.floor(q); };
  const v = (x, y, n, s) => { const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b); return lerp(lerp(h(i, j, n, s), h(i + 1, j, n, s), u), lerp(h(i, j + 1, n, s), h(i + 1, j + 1, n, s), u), w); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / N, y = j / N, k = (j * N + i) * 4; let f = 0, a = .5; for (let o = 0; o < 5; o++) { f += a * v(x, y, 6 << o, o); a *= .5; }
    let c = 9; const n = 18, X = Math.floor(x * n), Y = Math.floor(y * n); for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) c = Math.min(c, Math.hypot(X + p + h(X + p, Y + q, n, 5) - x * n, Y + q + h(X + p, Y + q, n, 6) - y * n));
    d[k] = clamp((f - .18) * 1.55) * 255; d[k + 1] = (v(x, y, 110, 9) * .6 + v(x, y, 54, 8) * .4) * 255; d[k + 2] = clamp(c) * 255; d[k + 3] = v(x, y, 4, 12) * 255;
  }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}

// ---------- matériaux ----------
const PARS = `uniform float uTh,uAir,uSunK;
vec3 thRamp(float t){float x=clamp((t-10.)/35.,0.,1.);vec3 c=x<.2?mix(vec3(.043,.016,.125),vec3(.239,.039,.431),x/.2):x<.4?mix(vec3(.239,.039,.431),vec3(.62,.122,.388),(x-.2)/.2):x<.55?mix(vec3(.62,.122,.388),vec3(.851,.267,.169),(x-.4)/.15):x<.7?mix(vec3(.851,.267,.169),vec3(.949,.549,.118),(x-.55)/.15):x<.85?mix(vec3(.949,.549,.118),vec3(.976,.824,.29),(x-.7)/.15):mix(vec3(.976,.824,.29),vec3(1.,.984,.902),(x-.85)/.15);return pow(c,vec3(2.2));}
uniform float uT,uWind,uExt,uGrassH,uBloom,uWet,uTrans,uDry,uStalk;uniform vec3 uCam,uPl,uCtr,uCtn,uSunD,uSunC,uSkyC,uGrassA,uGrassB,uGreen,uLeafT;uniform vec4 uMound;uniform sampler2D uBurn,uMap,uHt,uNoise;
vec2 muv(vec2 p){return p/(2.*uExt)+.5;}float gnd(vec2 p){return texture2D(uHt,((p+uExt)/2.+.5)/261.).r;}
`;
// tout ce qui passe entre la caméra et la tortue s'efface en pointillé
const FADE = `float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float seeThrough(vec3 w){vec3 a=uPl+vec3(0.,.6,0.)-uCam;float L=length(a);a/=L;vec3 b=w-uCam;float t=dot(b,a);float q=length(b-a*t);float rr=mix(3.,1.25,clamp(t/L,0.,1.));float k=max(smoothstep(rr*.6,rr,q),smoothstep(L-1.4,L-.2,t));return min(k,smoothstep(1.6,4.2,length(b)));}
`;
// lumière diffuse enveloppante + lumière qui traverse les feuilles
const LAMB = THREE.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
  'float dn=dot(geometryNormal,directLight.direction);float dotNL=saturate(dn*.72+.28)*.92+uTrans*(saturate(-dn*.7+.3)*.55+pow(saturate(dot(geometryViewDir,-directLight.direction)),5.)*1.5);\nreflectedLight.directDiffuse+=directLight.color*pow(saturate(dot(geometryNormal,normalize(directLight.direction+geometryViewDir))),SPP)*(SPK+uWet*.12)*saturate(dn*2.);').replace('void RE_Direct_Lambert', '#ifndef SPK\n#define SPK .05\n#define SPP 20.\n#endif\nvoid RE_Direct_Lambert');
const THERMO = (k, lf) => `if(uTh>.001){${typeof k === 'number' ? `float Te=${k.toFixed(1)};` : `float sl=1.;\n#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0\nsl=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);\n#endif\nfloat Te=uAir+sl*uSunK*${k === 'ground' || k === 'turf' ? '1.' : '.45'};`}vec3 tc=thRamp(Te)*(${k === 'ground' ? '.8+.2*normal.y' : '.9'});${k === 'ground' ? 'float fw=max(fwidth(Te),.02);tc=mix(tc,vec3(.9),(1.-smoothstep(.6,1.6,abs(Te-25.)/fw))*.75);tc=mix(tc,vec3(.9),(1.-smoothstep(.6,1.6,abs(Te-30.)/fw))*.75);tc=mix(tc,vec3(.02),(1.-smoothstep(1.,2.4,abs(Te-38.)/fw))*.85);' : ''}outgoingLight=mix(outgoingLight,tc,uTh);}`;
export function patch(m, { vp = '', vb = '', fp = '', fc = '', nm = '', leafy = false, fade = false, end = '', depth = false, th = 'leaf', spec = null }) {
  if (spec) m.defines = { SPK: spec[0].toFixed(3), SPP: spec[1].toFixed(1) };
  const a2c = leafy && !!m.map;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PARS + (depth ? '' : 'varying vec3 vW;\n') + vp + '\n').replace('#include <begin_vertex>', vb || '#include <begin_vertex>');
    if (!depth) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
#ifdef USE_INSTANCING
vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
#else
vW=(modelMatrix*vec4(transformed,1.)).xyz;
#endif`);
    else return;
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS + 'varying vec3 vW;\n' + FADE + fp + '\n');
    if (leafy) f = f.replace('#include <lights_lambert_pars_fragment>', LAMB).replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;\n#ifdef USE_NORMALMAP_TANGENTSPACE\nmat3 tbn=getTangentFrame(-vViewPosition,normal,vNormalMapUv);\n#endif'); if (nm) f = f.replace('#include <normal_fragment_maps>', nm);
    f = f.replace('#include <alphatest_fragment>', (a2c ? '{vec2 lq=fwidth(vMapUv)*vec2(textureSize(map,0));float lv=clamp(log2(max(lq.x,lq.y))*.25,0.,1.);if(diffuseColor.a<mix(.46,.2,lv))discard;diffuseColor.a=1.;}' : '#include <alphatest_fragment>\n') + fc + (fade ? '{float sk=seeThrough(vW);if(sk<.999&&sk<ign(gl_FragCoord.xy+uFr*5.588238)*.94+.05)discard;}' : ''))
      .replace('#include <opaque_fragment>', THERMO(th, leafy) + end + 'gl_FragColor=vec4(min(max(outgoingLight,vec3(0.)),vec3(9.)),' + (a2c ? 'diffuseColor.a' : '1.') + ');');
    s.fragmentShader = f.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=clamp(diffuseColor.rgb,0.,1.4);');
  };
  m.customProgramCacheKey = () => vp + vb + fc + nm + end + leafy + fade + depth + th; return m;
}
const SWAY = `vec3 transformed=position;vec3 org=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float bn=texture2D(uBurn,muv(org.xz)).r;
float gu=.55+.45*sin(uT*.6+org.x*.021+org.z*.016);float ph=org.x*.13+org.z*.17;float sw=aC.w*uWind*gu;
`;
const LEAFV = SWAY + `transformed=mix(aC.xyz,transformed,(1.-smoothstep(.22,.6,bn))*BLM);
transformed.xz+=sw*vec2(sin(uT*1.25+ph)+.35*sin(uT*3.1+ph*2.+position.y*.5),cos(uT*1.05+ph*1.3)*.8+.3*sin(uT*3.7+position.x));
transformed+=normal*(sin(uT*4.6+aC.x*2.1+aC.z*3.7)*.09*uWind*gu);if(bn>.6)transformed=vec3(0.,-50.,0.);`;

// ---------- géométries ----------
class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.a = []; this.i = []; }
  v(p, n, u, c, a) { this.p.push(...p); this.n.push(...n); this.u.push(...u); this.c.push(...c); this.a.push(...a); return this.p.length / 3 - 1; }
  done() { const g = new THREE.BufferGeometry(), s = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); s('position', this.p, 3); s('normal', this.n, 3); s('uv', this.u, 2); s('color', this.c, 3); s('aC', this.a, 4); g.setIndex(this.i); return g; }
}
function tube(G, pts, rad, sides, col, H, sub = 1, tw = 5) { // courbe lissée ; uv en tours et en longueur, pour que l'écorce suive la branche
  if (sub > 1) { const c = new THREE.CatmullRomCurve3(pts), n = (pts.length - 1) * sub, p2 = [], r2 = []; for (let i = 0; i <= n; i++) { const t = i / n, f = t * (rad.length - 1), k = Math.min(rad.length - 2, Math.floor(f)); p2.push(c.getPoint(t)); r2.push(lerp(rad[k], rad[k + 1], f - k) * (1 + .09 * Math.sin(i * 2.3 + pts[0].x) * (sub > 1 ? 1 : 0))); } pts = p2; rad = r2; }
  const t = V3(), a = V3(), b = V3(), rows = [], rep = Math.max(1, Math.round(rad[0] * TAU / tw)); let len = 0;
  pts.forEach((p, i) => {
    const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], row = []; if (i) len += p.distanceTo(o); t.subVectors(q, o).normalize(); if (i) a.addScaledVector(t, -a.dot(t)).normalize(); else a.set(1, 0, .3).cross(t).normalize(); b.crossVectors(t, a);
    for (let k = 0; k <= sides; k++) { const an = k / sides * TAU, c = Math.cos(an), s = Math.sin(an), x = a.x * c + b.x * s, y = a.y * c + b.y * s, z = a.z * c + b.z * s; row.push(G.v([p.x + x * rad[i], p.y + y * rad[i], p.z + z * rad[i]], [x, y, z], [k / sides * rep, len / tw], col, [p.x, p.y, p.z, Math.pow(clamp(p.y / H), 1.6) * .9])); } rows.push(row);
  });
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < sides; k++) G.i.push(rows[i][k], rows[i + 1][k], rows[i][k + 1], rows[i][k + 1], rows[i + 1][k], rows[i + 1][k + 1]);
}
const CFG = { // cartes de feuillage : nombre, taille, lobes, tiges, grosseur, écorce
  arbousier: [150, 6.4, 8, 4, .62, [.34, .2, .13]], bruyere: [120, 5.2, 7, 5, .38, [.2, .15, .11]], lentisque: [170, 4.9, 9, 5, .42, [.22, .16, .12]], myrte: [130, 4.2, 7, 6, .3, [.3, .21, .15]],
  cretois: [72, 3.2, 5, 5, .16, [.26, .19, .14]], filaire: [140, 4.6, 8, 5, .34, [.24, .2, .16]], calicotome: [130, 4, 7, 7, .22, [.2, .22, .12]], genet: [84, 2.3, 6, 8, .1, [.2, .22, .1]], lavande: [56, 2.4, 5, 6, .08, [.25, .2, .15]], immortelle: [54, 2.1, 5, 7, .07, [.3, .27, .2]],
  ciste: [66, 3.3, 5, 5, .16, [.24, .17, .12]], ronce: [110, 4.3, 7, 5, .16, [.26, .12, .1]], liege: [330, 12.5, 14, 1, 2.6, [.2, .145, .105]],
};
const SHINE = { arbousier: .16, lentisque: .12, myrte: .13, filaire: .11, ronce: .07, liege: .06, ciste: .04 }; // feuilles vernissées ou mates
const TOP = { lavande: 15, immortelle: 17 }; // fleurs dressées au-dessus du feuillage
function shrub(sp, vi) {
  const [R0, H0, B0] = W.SPECIES[sp].v[vi], [n, sz, nb, ns, tr, bk] = CFG[sp], q = rng(vi * 31 + sp.length * 7 + sp.charCodeAt(0)), L = new Geo(), B = new Geo(), F = new Geo(), hy = (H0 - B0) / 2, cy = B0 + hy, blobs = [], up = V3(0, 1, 0), J = k => V3(q() - .5, q() - .5, q() - .5).multiplyScalar(k);
  for (let i = 0; i < nb; i++) { const a = i / nb * TAU + q() * .7, u = i === 0 ? 0 : q.range(.4, .68), v = i === 0 ? .45 : q.range(-.55, .5); blobs.push({ c: V3(Math.cos(a) * u * R0, cy + v * hy, Math.sin(a) * u * R0), r: R0 * q.range(.36, .5), y: hy * q.range(.4, .56) }); }
  const card = (G, c, nrm, s, ao, sway, jit = 1.5, roll = .9) => {
    const z = nrm.clone().add(J(jit)).normalize(), xa = V3().crossVectors(up, z).normalize(), ya = V3().crossVectors(z, xa), ro = q.range(-roll, roll), X = xa.clone().multiplyScalar(Math.cos(ro)).addScaledVector(ya, Math.sin(ro)), Y = ya.clone().multiplyScalar(Math.cos(ro)).addScaledVector(xa, -Math.sin(ro)), t = q.range(.82, 1.12), k = [ao * t, ao * t * q.range(.96, 1.04), ao * t * q.range(.86, 1.02)];
    const id = [[-.5, -.42], [.5, -.42], [.5, .58], [-.5, .58]].map(([a, b]) => { const p = c.clone().addScaledVector(X, a * s).addScaledVector(Y, b * s), m = nrm.clone().multiplyScalar(1.6).addScaledVector(X, a * .8).addScaledVector(Y, b * .5).normalize(); return G.v([p.x, p.y, p.z], [m.x, m.y, m.z], [a + .5, b + .42], k, [c.x, c.y, c.z, sway]); }); G.i.push(id[0], id[1], id[2], id[0], id[2], id[3]);
  };
  for (let i = 0; i < n; i++) {
    const b = blobs[i % nb], th = q() * TAU, y = q.range(-.75, 1), s = Math.sqrt(1 - Math.min(1, y * y)), d = V3(Math.cos(th) * s, y, Math.sin(th) * s), m = q.range(.62, 1.04), c = V3(b.c.x + d.x * b.r * m, Math.max(b.c.y + d.y * b.y * m, B0 * .9 + sz * .2), b.c.z + d.z * b.r * m);
    const o = V3(c.x / R0, (c.y - cy) / hy, c.z / R0), ao = lerp(.5, 1.08, smooth(.25, 1, o.length())) * lerp(.72, 1.05, smooth(-1, .5, o.y)), nn = d.clone().multiplyScalar(.6).addScaledVector(o, .75).add(V3(0, .25, 0)).normalize(), sway = Math.pow(clamp(c.y / H0), 1.6) * .9;
    card(L, c, nn, sz * q.range(.75, 1.2), ao, sway); if (BLOOM[sp] && !TOP[sp] && o.y > -.35 && i % 2 === 0 && o.length() > .62) card(F, c.clone().addScaledVector(nn, sz * .12), nn, sz * q.range(.6, .95), Math.min(1, ao * 1.15), sway, .7);
  }
  if (TOP[sp]) for (let i = 0; i < TOP[sp]; i++) { const a = q() * TAU, d = Math.sqrt(q()) * R0 * .85, b = q() * TAU, c = V3(Math.cos(a) * d, H0 * q.range(.86, 1.08) * (1 - .22 * (d / R0) ** 2), Math.sin(a) * d); card(F, c, V3(Math.cos(b), .12, Math.sin(b)).normalize(), sz * q.range(.85, 1.1), q.range(.85, 1.1), .85, 0, .12); }
  const B2 = new Geo(), T = (p, r, n, c, sub) => { tube(B, p, r, n, c, H0, sub); tube(B2, p, r, Math.max(4, n >> 1), c, H0); };
  if (sp === 'liege') {
    const c = [], rr = []; for (let i = 0; i <= 7; i++) { const t = i / 7; c.push(V3(Math.sin(t * 3 + vi) * 2.2 * t, t * (B0 + hy * .5), Math.cos(t * 2.2 + vi * 2) * 1.8 * t)); rr.push(tr * (1 + .5 * Math.exp(-t * 9)) * (1 - t * .45)); } T(c, rr, 22, bk, 3);
    for (const b of blobs) { const s = c[4 + Math.floor(q() * 3)]; T([s, s.clone().lerp(b.c, .5).add(V3(0, -2, 0)), b.c], [1.2, .8, .3], 10, bk, 5); }
  } else for (let i = 0; i < Math.max(ns, nb - 1); i++) {
    const e = blobs[(i + 1) % nb].c, a = i / ns * TAU + q(), s = V3(Math.cos(a) * tr * 1.1, -.4, Math.sin(a) * tr * 1.1), t = tr * q.range(.6, 1);
    T([s, s.clone().lerp(e, .33).add(J(1.1)).add(V3(0, .7, 0)), s.clone().lerp(e, .68).add(J(1.1)).add(V3(0, .5, 0)), e], [t, t * .72, t * .48, t * .16], 11, (t => bk.map(v => v * t))(q.range(.82, 1.2)), 5);
  }
  return [L.done(), B.done(), F.p.length ? F.done() : null, B2.done()];
}

// nappe qui suit la joueuse : chaque brin se replace de l'autre côté quand on avance
function carpet(base, n, tile, seed) {
  const g = new THREE.InstancedBufferGeometry(); for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setIndex(base.index);
  const q = rng(seed), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([q() * tile, q() * tile, q(), q()], i * 4); g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; g.userData = { max: n, n, tile }; return g;
}
const CARPET = tile => `const float TILE=${tile.toFixed(1)};vec2 wp=aO.xy+floor((uCtr.xz-aO.xy)/TILE+.5)*TILE;vec4 mp=texture2D(uMap,muv(wp));vec4 bu=texture2D(uBurn,muv(wp));vec2 ed=abs(wp-uCtr.xz)/(TILE*.5);float eg=1.-smoothstep(.8,1.,max(ed.x,ed.y));float rot=aO.z*6.2832;mat2 rm=mat2(cos(rot),-sin(rot),sin(rot),cos(rot));
`;
/** Moitié des cartes de feuillage, agrandies autour de leur centre : même silhouette de loin, deux fois moins de travail. */
function half(g, k = 1.36) { const n = Math.floor(g.attributes.position.count / 8) * 4, o = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'uv', 'color', 'aC']) { const s = g.attributes[a], v = s.array.slice(0, n * s.itemSize); if (a === 'position') for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) { const c = g.attributes.aC.array[i * 4 + q]; v[i * 3 + q] = c + (v[i * 3 + q] - c) * k; } o.setAttribute(a, new THREE.BufferAttribute(v, s.itemSize)); } o.setIndex(Array.from(g.index.array.slice(0, n / 4 * 6))); return o; }
const attrs = (g, o) => { for (const k in o) g.setAttribute(k, new THREE.Float32BufferAttribute(o[k][0], o[k][1])); return g; };

export function build(scene, Q) {
  U.uNoise.value = noiseTex(); const out = { leaf: {}, bloom: {} };
  // sol
  { const G = soils(); U.uLit.value = G.lit; U.uSol.value = G.sol; U.uFeu.value = G.feu; U.uN1.value = G.n1; U.uN2.value = G.n2; U.uBark.value = bark(); U.uGra.value = granite(); }
  const gm = patch(new THREE.MeshLambertMaterial(), {
    fp: 'uniform sampler2D uLit,uSol,uFeu,uN1,uN2;float hb(float w,float a,float b){return smoothstep(-.16,.16,w-.5+(b-a)*.34);}',
    fc: `vec2 q=vW.xz,uvg=q*.29;vec2 uvb=mat2(.79,-.61,.61,.79)*q*.171+.37;vec4 mp=texture2D(uMap,muv(q)),bu=texture2D(uBurn,muv(q));vec3 n1=texture2D(uNoise,q*.011).rgb,n2=texture2D(uNoise,q*.047+.3).rgb,n3=texture2D(uNoise,q*.19).rgb;
float mz=smoothstep(.44,.56,n2.g+(n3.g-.5)*.3);vec4 tL=mix(texture2D(uLit,uvg),texture2D(uLit,uvb),mz),tS=mix(texture2D(uSol,uvg),texture2D(uSol,uvb),mz),tF=mix(texture2D(uFeu,uvg),texture2D(uFeu,uvb),mz),nA=mix(texture2D(uN1,uvg),texture2D(uN1,uvb),mz)*2.-1.;vec2 nF=mix(texture2D(uN2,uvg).rg,texture2D(uN2,uvb).rg,mz)*2.-1.;
vec3 soil=tS.rgb*mix(vec3(.42,.3,.21),vec3(.72,.56,.42),n2.r),c=soil;float hg=tS.a;vec2 gN=nA.ba;
float a=hb(smoothstep(.04,.5,mp.a*(.55+n2.r)),hg,tL.a);c=mix(c,tL.rgb*mix(.85,1.5,n2.r),a);hg=mix(hg,tL.a,a);gN=mix(gN,nA.rg,a);
a=hb(smoothstep(.1,.6,mp.r*(.45+n3.r)),hg,tF.a);c=mix(c,mix(tF.rgb*uGreen*vec3(8.,6.2,17.),dot(tF.rgb,vec3(.4,.5,.1))*vec3(1.05,.82,.5),clamp(uDry*.75+.22+(n1.g-.5)*.5,0.,1.))*mix(.7,1.25,n1.r),a);hg=mix(hg,tF.a,a);gN=mix(gN,nF,a);
a=hb(smoothstep(.22,.72,mp.g+(n3.r-.5)*.5),hg,tS.a);c=mix(c,tS.rgb*mix(vec3(.95,.86,.76),vec3(1.35,1.22,1.06),n2.g),a);hg=mix(hg,tS.a,a);gN=mix(gN,nA.ba,a);
c*=mix(.55,1.18,smoothstep(.02,.6,hg));float far=smoothstep(150.,200.,max(abs(vW.x),abs(vW.z)));c=mix(c,uGreen*mix(.3,.8,n2.r),far*.8);
c*=1.-.45*max(smoothstep(.45,.95,mp.b),uWet*.6);c=mix(c,mix(vec3(.014,.012,.011),vec3(.11,.105,.1),smoothstep(.3,.9,hg*.6+n3.r*.5)),smoothstep(.08,.4,bu.r+(n3.r-.5)*.25));
float md=length(q-uMound.xy);c=mix(c,soil*.8,uMound.w*(1.-smoothstep(uMound.z,uMound.z+1.,md+(tS.a-.3)*1.2)));diffuseColor.rgb=c;`,
    nm: `normal=normalize(normal+(viewMatrix*vec4(gN.x,0.,gN.y,0.)).xyz*.95);`,
    end: `outgoingLight+=vec3(1.,.28,.05)*pow(bu.g,2.)*smoothstep(.4,.7,n3.b*.5+hg*.6)*2.4;`, th: 'ground',
  });
  const ground = new THREE.Mesh(W.groundGeometry(), gm); ground.receiveShadow = true; ground.renderOrder = 5; scene.add(ground);

  // arbustes et arbres
  const q = new THREE.Quaternion(), Y = V3(0, 1, 0);
  for (const sp in W.SPECIES) {
    RELIEF = true; const map = TX[sp](); RELIEF = false; const bt = {}, bm = BLOOM[sp] && (Object.values(BLOOM[sp]).forEach(k => { if (!bt[k]) { bt[k] = BL[k](); HERBIER.fleur[k] = bt[k].userData.cv; } }), Object.values(bt)[0]), def = b => `#define BLM ${b}\nattribute vec4 aC;`, opt = { map, vertexColors: true, side: THREE.DoubleSide, alphaTest: .4 };
    const lm = patch(new THREE.MeshLambertMaterial({ ...opt, normalMap: map.userData.n, normalScale: new THREE.Vector2(.9, .9) }), { spec: [SHINE[sp] ?? .03, 26], vp: def('1.'), vb: LEAFV, fc: `diffuseColor.rgb*=uLeafT;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.022,.018),smoothstep(.05,.4,texture2D(uBurn,muv(vW.xz)).r));`, leafy: true, fade: true }); HERBIER.feuille[sp] = map.userData.cv;
    const fm = bm && patch(new THREE.MeshLambertMaterial({ ...opt, map: bm }), { spec: [.03, 16], vp: def('1.'), vb: LEAFV, leafy: true, fade: true });
    const dm = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .4 }), { vp: def('1.'), vb: LEAFV, depth: true });
    const tm = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), {
      vp: 'attribute vec4 aC;varying float vB;varying float vO;varying vec2 vK;', vb: SWAY + 'vK=uv;vB=bn;vO=fract(sin(org.x*12.9+org.z*78.2)*437.5);transformed.xz+=sw*vec2(sin(uT*1.25+ph),cos(uT*1.05+ph*1.3)*.8);', fp: 'varying float vB;varying float vO;varying vec2 vK;uniform sampler2D uBark;float BH(vec2 u){vec4 b=texture2D(uBark,u);return ' + (sp === 'liege' ? 'b.r' : 'b.g*.8+texture2D(uBark,u*vec2(2.,2.6)+.31).g*.3') + ';}', fade: true,
      nm: `{vec2 dx=dFdx(vK),dy=dFdy(vK);float h0=BH(vK),hx=BH(vK+dx)-h0,hy=BH(vK+dy)-h0;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1);vec3 nb=abs(dt)*normal-sign(dt)*(hx*R1+hy*R2)*${sp === 'liege' ? '.75' : '.14'};normal=normalize(mix(normal,normalize(nb),smoothstep(.12,.03,max(length(dx),length(dy)))));}`,
      fc: `vec4 bk=texture2D(uBark,vK);float hB=BH(vK),b1=texture2D(uNoise,vec2(vW.x+vW.z,vW.y*.4)*.1).r;${sp === 'liege' ? `vec3 lg=mix(vec3(.045,.03,.02),mix(vec3(.27,.215,.165),vec3(.4,.35,.29),b1),smoothstep(.12,.72,hB))*mix(.75,1.2,bk.a);if(vO>.35){float cu=vW.y-gnd(vW.xz)-15.-vO*5.-(b1-.5)*1.6;vec3 nu=mix(vec3(.25,.105,.055),vec3(.13,.072,.05),smoothstep(.5,.95,vO))*mix(.6,1.25,bk.g)*mix(.8,1.1,b1);lg=mix(nu,lg,smoothstep(-.05,.1,cu));lg*=mix(1.,.35,smoothstep(.35,0.,abs(cu-.12)));}diffuseColor.rgb=lg;` : `diffuseColor.rgb*=mix(.4,1.75,smoothstep(.15,.85,hB))*mix(.8,1.2,bk.a);`}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.36,.28)*mix(.6,1.1,bk.a),bk.b*smoothstep(.35,.6,b1)*.6);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1,.14,.035)*mix(.6,1.3,bk.a),smoothstep(.45,.75,b1+bk.a*.2)*smoothstep(7.,0.,vW.y-gnd(vW.xz))*.6);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016),smoothstep(.1,.5,vB)*.94);`,
    });
    W.SPECIES[sp].v.forEach((_, vi) => {
      const L = W.shrubs.filter(s => s.sp === sp && s.vi === vi); if (!L.length) return; const [lg, bg, fg, b2] = shrub(sp, vi), l2 = half(lg), n = L.length, I = (g, m) => new THREE.InstancedMesh(g, m, n), lo = [I(lg, lm), I(l2, lm)], tr = [I(bg, tm), I(b2, tm)], fl = fg ? [I(fg, fm), I(half(fg), fm)] : [], sl = shadowOnly(I(l2, lm)), st = shadowOnly(I(b2, tm));
      const it = L.map(s => ({ x: s.x, y: s.y + s.h * .5, z: s.z, r: Math.max(s.r, s.h * .5) + CFG[sp][1] * .4, m: new THREE.Matrix4().compose(V3(s.x, s.y, s.z), q.setFromAxisAngle(Y, s.rot), V3(s.s, s.s, s.s)), c: new THREE.Color().setHSL(.24 + (s.tint - .5) * .07, .25, .78 + ((s.tint * 7) % 1) * .2) })); lo.forEach(o => { o.setColorAt(0, it[0].c); o.instanceColor.array.fill(1); });
      for (const o of [...lo, ...tr, ...fl]) { o.frustumCulled = false; o.receiveShadow = true; scene.add(o); } sl.customDepthMaterial = dm; scene.add(sl, st); if (fg) (out.bloom[sp] ||= { l: [], m: fm, t: bt }).l.push(...fl); flock(it, [0, 1].map(k => ({ meshes: [lo[k], tr[k], ...(fg ? [fl[k]] : [])], near: k ? 62 : 0, far: k ? 1e9 : 62 })), [sl, st], { key: (d, i) => d * 9 / i.r });
    });
  }

  // herbe : une nappe dense et fine autour de la tortue, une nappe plus simple au loin
  {
    const blades = (seed, nb, seg, stalk) => { const P = [], N = [], C = [], I = [], k = rng(seed); for (let b = 0; b < nb; b++) {
      const st = stalk && b === nb - 1, a = k() * TAU, d = Math.sqrt(k()) * .62, x = Math.cos(a) * d, z = Math.sin(a) * d, f = k() * TAU, w = st ? .011 : k.range(.021, .043), h = st ? 1.5 : k.range(.5, 1.15), be = st ? .28 : k.range(.25, .95), rr = k(), cf = Math.cos(f), sf = Math.sin(f), k0 = P.length / 3;
      for (let s = 0; s <= seg; s++) { const t = s / seg, ww = st ? w * (1 - t * .4) : w * (t < .3 ? .72 + t * .93 : Math.pow(1 - (t - .3) / .7, .72)), o = be * t * t * h, y = h * (t - be * be * t * t * t * .22); for (const e of s < seg || st ? [-1, 1] : [0]) { P.push(x + cf * o + e * sf * ww, y, z + sf * o - e * cf * ww); C.push(t, b * .173 % 1, rr, st ? 2 : e); const l = 1 - be * t * .5; N.push(-cf * .55 * be * t * 2 + e * sf * .62, l, -sf * .55 * be * t * 2 - e * cf * .62); } }
      for (let s = 0; s < seg; s++) { const q = k0 + s * 2; if (s < seg - 1 || st) I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); else I.push(q, q + 1, q + 2); }
      if (st) for (let i = 0; i < 9; i++) { const t = .66 + i * .038, o = be * t * t * h, y = h * (t - be * be * t * t * t * .22), a = i * 2.4, q = P.length / 3, px = x + cf * o, pz = z + sf * o, dx = Math.cos(a) * .042, dz = Math.sin(a) * .042; P.push(px, y, pz, px + dx - dz * .4, y + .035, pz + dz + dx * .4, px + dx + dz * .4, y + .035, pz + dz - dx * .4, px + dx * 1.15, y + .11, pz + dz * 1.15); for (let j = 0; j < 4; j++) { C.push(1, b * .173 % 1, rr, 2); N.push(dx * 12, .7, dz * 12); } I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    } const g = attrs(new THREE.BufferGeometry(), { position: [P, 3], normal: [N, 3], aB: [C, 4] }); g.setIndex(I); return g; };
    const mat = near => patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { spec: [.1, 18],
      vp: 'attribute vec4 aO;attribute vec4 aB;varying vec4 vB;', vb: (near ? CARPET(46).replaceAll('uCtr', 'uCtn') : CARPET(98)) + `float dn=length(wp-uCtn.xz);eg*=${near ? '1.-smoothstep(16.5,22.5,dn)' : 'smoothstep(14.,20.,dn)'};float on=step(aO.w*.95,mp.r*1.5+.03)*eg*step(smoothstep(.05,.36,bu.r),fract(aO.z*7.13)*.98);float hs=mix(.6,2.5,mp.r)*mix(.55,1.25,fract(aO.z*17.3))*uGrassH*on;if(aB.w>1.5)hs*=step(.72,fract(aO.z*5.7))*uStalk;vec3 transformed=vec3(rm*position.xz*mix(.8,1.3,aO.w)*smoothstep(0.,.35,on),0.).xzy;transformed.y=position.y*hs;vNormal=normalMatrix*normalize(vec3(rm*normal.xz,normal.y).xzy);
float gu=.5+.5*sin(uT*.9+wp.x*.06+wp.y*.04);transformed.xz+=aB.x*aB.x*hs*uWind*vec2(.28*sin(uT*2.1+wp.x*.3+wp.y*.2)+.22*gu,.18*cos(uT*1.7+wp.y*.35));
vec2 aw=wp+transformed.xz-uPl.xz;float dp=length(aw);float ps=1.-smoothstep(.7,2.,dp);transformed.xz+=aw/max(dp,.01)*ps*.8*aB.x;transformed.y*=1.-ps*.72;
transformed.xz+=wp;transformed.y+=gnd(wp)-.03;vB=vec4(aB.x,fract(aO.z*31.7+aB.y*1.7+aB.z),mp.r,aB.w);`,
      fp: 'varying vec4 vB;', fc: `float ue=clamp(vB.w,-1.,1.),dy=step(1.-uDry,fract(vB.y*7.31))+step(1.5,vB.w);vec3 gc=mix(uGrassA*1.25,uGrassB,smoothstep(.0,1.,vB.x)*(.55+.6*vB.y));gc=mix(gc,vec3(.5,.37,.17)*mix(.5,1.15,vB.x),clamp(dy,0.,1.)*.85);gc=mix(gc,vec3(.42,.31,.13),smoothstep(.8,1.,vB.x)*step(.62,vB.y)*.55);
diffuseColor.rgb=gc*mix(.5,1.12,smoothstep(0.,.55,vB.x))*mix(.8,1.18,vB.y);${near ? 'float fu=fwidth(ue);diffuseColor.rgb*=1.+(.3*(1.-smoothstep(.05,.2,abs(ue)))-.16*(.5+.5*cos(ue*15.)))*smoothstep(.55,.15,fu)*step(vB.w,1.5);' : ''}`, leafy: true, fade: true, th: 'turf',
    });
    const pousse = (m, w) => w * .95 < m[0] * 1.5 + .09, mesh = (g, n, tile, seed, m) => { const o = new THREE.Mesh(carpet(g, n, tile, seed), m); o.frustumCulled = false; o.receiveShadow = true; o.renderOrder = 3; scene.add(o); return o; }, add = (g, n, tile, seed, m, thin, ring, g2) => { const o = mesh(g, n, tile, seed, m); return [o, meadow(o, thin, { keep: pousse, ring, lod: g2 && [mesh(g2, n, tile, seed, m), 14] })]; };
    [out.grass, out.grassM] = add(blades(3, 5, 2, false), Q.grass, 98, 5, mat(false), [40, 84, .5], [14, 1e9]); [out.gras2, out.gras2M] = add(blades(29, 7, 5, true), Q.near, 46, 6, mat(true), null, [0, 22.5], blades(29, 7, 3, true)); out.gras2M.near = true;
  }

  // bruit lu par le processeur (répartition des fleurs)
  { const nd = U.uNoise.value.image.data; out.noise = (u, v) => { const x = ((u % 1) + 1) % 1 * 256 - .5, y = ((v % 1) + 1) % 1 * 256 - .5, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, t = (p, q) => nd[(((q + 256) % 256) * 256 + (p + 256) % 256) * 4] / 255; return lerp(lerp(t(i, j), t(i + 1, j), a), lerp(t(i, j + 1), t(i + 1, j + 1), a), b); }; }

  // litière de feuilles mortes
  {
    const m = patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { spec: [.07, 14], vp: 'attribute vec4 aO;attribute vec2 aL;varying vec3 vB;varying vec2 vL;', vb: CARPET(66).replaceAll('uCtr', 'uCtn') + `float on=step(aO.w*.8+.06,mp.a+.12)*step(mp.b,.9)*eg*(1.-smoothstep(.05,.2,bu.r));float ty=fract(aO.z*23.),sz=mix(.42,.95,fract(aO.z*9.1))*(ty>.75?1.35:1.);vec3 transformed=vec3(rm*(position.xz*vec2(1.,ty<.3?1.35:ty>.88?.55:.95))*sz*on,0.).xzy;transformed.y=position.y*mix(.3,2.4,aO.w)*sz+position.x*(fract(aO.z*5.)-.5)*.5*on+.02;vNormal=normalMatrix*normalize(vec3(rm*(normal.xz+vec2((fract(aO.z*5.)-.5)*-.5,0.)),normal.y).xzy);transformed.xz+=wp;transformed.y+=gnd(wp)+.03;vB=vec3(fract(aO.z*13.),aO.w,ty);vL=aL;`, fp: 'varying vec3 vB;varying vec2 vL;', fc: `{vec3 a=mix(vec3(.12,.055,.024),vec3(.4,.23,.095),vB.x);a=mix(a,vec3(.34,.085,.035),step(.84,vB.y));a=mix(a,vec3(.27,.205,.125),step(vB.y,.12));float u=abs(vL.x),x=vL.y*7.-u*.5,d=abs(fract(x)-.5),w=fwidth(x),nz=texture2D(uNoise,vL*vec2(.13,.3)+vB.xy).r;a*=mix(.5,1.35,nz);a*=1.+.7*(1.-smoothstep(.03,.1,u));a*=1.-.3*(1.-smoothstep(.0,.16,d))*smoothstep(.7,.2,w);a*=mix(1.,.6,smoothstep(.72,1.,u));if(u>.96-.34*step(.55,vB.z)*step(.3,abs(fract(vL.y*6.)-.5)*2.)*step(.0,1.))discard;diffuseColor.rgb=gl_FrontFacing?a:a*1.25+.02;}`, leafy: true, fade: true, th: 'turf' });
    const o = new THREE.Mesh(carpet(leafGeo(), Q.litter, 66, 12), m); o.frustumCulled = false; o.receiveShadow = true; scene.add(o); out.litter = o; out.litterM = meadow(o, [26, 48, .4], { keep: (m, w) => w * .8 + .06 < m[3] + .18 && m[2] < .94 }); out.litterM.near = true;
  }

  // rochers de granite
  {
    const vs = [.075, .15].map(res => [0, 1, 2, 3].map(v => { const k = rng(v * 5 + 2), pl = []; for (let i = 0; i < 7; i++) { const a = k() * TAU, b = k.range(-.2, 1), c = Math.sqrt(1 - Math.min(1, b * b)); pl.push([Math.cos(a) * c, b, Math.sin(a) * c, k.range(.66, .88)]); } const tf = []; for (let i = 0; i < 2 + (v & 1); i++) { const a = k() * TAU, h = k.range(-.15, .35), r = k.range(.24, .38); tf.push([Math.cos(a) * (.86 + r * .35), h, Math.sin(a) * (.86 + r * .35), r]); } return mesh((x, y, z) => { let d = Math.hypot(x * (1 + v * .06), y * 1.25, z * (1.1 - v * .05)) - .9; for (const p of pl) d = Math.max(d, x * p[0] + y * p[1] + z * p[2] - p[3]); for (const t of tf) d = Math.max(d, -(Math.hypot((x - t[0]) * 1.1, (y - t[1]) * 1.45, (z - t[2]) * 1.1) - t[3])); return d + (noise3(x * 2.3 + v * 9, y * 2.3, z * 2.3) - .5) * .17 + (noise3(x * 7, y * 7 + v, z * 7) - .5) * .045; }, [-1.15, -1.1, -1.15], [1.15, 1.1, 1.15], res); }));
    const m = patch(new THREE.MeshLambertMaterial(), { fc: `vec3 wn=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));wn/=wn.x+wn.y+wn.z;vec3 g1=texture2D(uNoise,vW.xz*.16).rgb*wn.y+texture2D(uNoise,vW.xy*.16).rgb*wn.z+texture2D(uNoise,vW.zy*.16).rgb*wn.x,g2=texture2D(uNoise,vW.xz*.5).rgb*wn.y+texture2D(uNoise,vW.xy*.5).rgb*wn.z+texture2D(uNoise,vW.zy*.5).rgb*wn.x,g3=texture2D(uNoise,vW.xz*.07+.4).rgb*wn.y+texture2D(uNoise,vW.xy*.07+.4).rgb*wn.z+texture2D(uNoise,vW.zy*.07+.4).rgb*wn.x;vec3 g4=texture2D(uNoise,vW.xz*2.1).rgb*wn.y+texture2D(uNoise,vW.xy*2.1).rgb*wn.z+texture2D(uNoise,vW.zy*2.1).rgb*wn.x;float up=smoothstep(.15,.75,normalize(inverseTransformDirection(normalize(vNormal),viewMatrix)).y);
vec3 w4=wn*wn*wn;w4/=w4.x+w4.y+w4.z;vec4 gt=texture2D(uGra,vW.zy*.62)*w4.x+texture2D(uGra,vW.xz*.62)*w4.y+texture2D(uGra,vW.xy*.62)*w4.z;float hR=gt.a;vec3 c=gt.rgb*mix(vec3(.5,.45,.4),vec3(.86,.8,.72),g1.r)*mix(.66,1.08,g2.g);
c*=1.-smoothstep(.45,.75,texture2D(uNoise,vec2(vW.x*.9+vW.z*.9,vW.y*.06)).r)*(1.-up)*.4;float gn=(gt.a-.5)*.13+(g4.r-.5)*.16;
float l1=smoothstep(.54,.58,g3.r+gn)*(.3+up*.6);c=mix(c,vec3(.27,.26,.2)*mix(.6,1.15,g4.g),l1*.72);float l2=smoothstep(.61,.63,g1.b*.55+g3.b*.55+gn);c=mix(c,vec3(.075,.085,.07),l2*.75);float l3=smoothstep(.645,.67,g2.r*.55+g3.g*.55+gn)*(.25+up*.75);c=mix(c,vec3(.26,.27,.1)*mix(.5,1.2,g4.b),l3*.75);c=mix(c,vec3(.4,.2,.04)*mix(.6,1.15,g4.g),smoothstep(.73,.75,g1.g*.55+g3.b*.55+gn)*up*.8);
float ms=smoothstep(1.7,0.,vW.y-gnd(vW.xz))*smoothstep(.3,.6,g1.r+gn);c=mix(c,vec3(.075,.105,.03)*mix(.5,1.5,g4.r),ms*.9);hR=mix(hR,g4.r*1.4,max(ms,l1*.5));c=mix(c,c*.16,smoothstep(.1,.5,texture2D(uBurn,muv(vW.xz)).r));diffuseColor.rgb=c*(1.-uWet*.35);`, fp: 'uniform sampler2D uGra;', nm: `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(hR)*R1+dFdy(hR)*R2)*.045);}`, fade: true });
    for (let v = 0; v < 4; v++) { const L = W.rocks.filter(o => o.vi === v), O = [0, 1].map(k => new THREE.InstancedMesh(vs[k][v], m, L.length)), sh = shadowOnly(new THREE.InstancedMesh(vs[1][v], m, L.length)); O.forEach(o => { o.receiveShadow = true; o.frustumCulled = false; scene.add(o); }); scene.add(sh); flock(L.map(s => ({ x: s.x, y: s.y + s.s * .16, z: s.z, r: s.s * 1.2, m: new THREE.Matrix4().compose(V3(s.x, s.y + s.s * .16, s.z), q.setFromEuler(new THREE.Euler(Math.sin(s.rot * 3) * .2, s.rot, 0)), V3(s.s, s.s * .95, s.s)) })), O.map((o, k) => ({ meshes: [o], near: k ? 16 : 0, far: k ? 1e9 : 16 })), [sh], { key: (d, i) => d / i.r }); }
  }

  // ruisseau
  {
    const P = [], I = [], Z = 240; let k = 0; for (let z = -Z; z <= Z; z += 2) { const x = W.streamX(z); for (const s of [-1, 0, 1]) P.push(x + s * 4.6, W.waterY(z), z); if (z < Z) I.push(k, k + 3, k + 1, k + 1, k + 3, k + 4, k + 1, k + 4, k + 2, k + 2, k + 4, k + 5); k += 3; }
    const g = attrs(new THREE.BufferGeometry(), { position: [P, 3] }); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: PARS + `varying vec3 vW;float wh(vec2 p){float t=uT;return texture2D(uNoise,p*vec2(.11,.055)+vec2(0.,-t*.045)).r*.62+texture2D(uNoise,p*vec2(.33,.19)+vec2(.02*sin(t*.7),-t*.11)).g*.27+texture2D(uNoise,p*vec2(.95,.6)+vec2(.3,-t*.2)).b*.11;}
void main(){vec2 p=vW.xz;float dp=vW.y-gnd(p),h0=wh(p);vec2 g=vec2(wh(p+vec2(.07,0.))-h0,wh(p+vec2(0.,.07))-h0)/.07;vec3 v=normalize(uCam-vW);float D=distance(uCam,vW);vec3 n=normalize(vec3(-g.x*.42,1.,-g.y*.42)*vec3(smoothstep(90.,10.,D),1.,smoothstep(90.,10.,D)));float f=.025+.975*pow(1.-max(dot(n,v),0.),5.);vec3 r=reflect(-v,n);
float can=smoothstep(.36,.54,texture2D(uNoise,p*.012+r.xz*.2).r*.75+r.y*.22);vec3 rf=mix(vec3(.035,.05,.022)*(.35+uSunC.g),uSkyC*.8,can*smoothstep(.02,.4,r.y));vec3 deep=mix(vec3(.085,.075,.04),vec3(.012,.026,.02),smoothstep(0.,.9,dp))*(.3+.7*uSunC.g);
vec3 col=mix(deep,rf,clamp(f*2.6+.05,0.,.92))+uSunC*pow(max(dot(n,normalize(v+uSunD)),0.),420.)*3.5*step(.05,uSunD.y);float ec=smoothstep(.1,.02,abs(dp-.05-(h0-.5)*.12))*smoothstep(.45,.6,texture2D(uNoise,p*.6+vec2(0.,-uT*.05)).g);col+=uSkyC*.05*ec;
gl_FragColor=vec4(col,smoothstep(0.,.07,dp)*clamp(mix(.3,.88,smoothstep(0.,1.,dp))+f*.9+ec*.05,0.,.96));}` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2; scene.add(o);
  }
  return out;
}
