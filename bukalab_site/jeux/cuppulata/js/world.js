// Le lieu : relief, ruisseau, sentier, clairières, arbustes. 1 unité = 10 cm.
import * as THREE from 'three';
import { clamp, lerp, smooth, rng, noise2, fbm2 } from './util.js';

export const PLAY = 150;         // demi-côté jouable
export const EXT = 260;          // demi-côté du relief dessiné
const GN = 261, GS = 2 * EXT / (GN - 1);

export const streamX = z => 55 + 28 * Math.sin(z * .021 + 1) + 9 * Math.sin(z * .05);
export const pathZ = x => -10 + 34 * Math.sin(x * .017 + .6) + 8 * Math.sin(x * .047);
export const path2X = z => -70 + 18 * Math.sin(z * .022);
const dCurve = (f, u, v) => { const s = (f(u + 1) - f(u - 1)) / 2; return Math.abs(v - f(u)) / Math.sqrt(1 + s * s); };
export const dStream = (x, z) => dCurve(streamX, z, x);
export const dPath = (x, z) => Math.min(dCurve(pathZ, x, z), z < pathZ(x) + 4 ? dCurve(path2X, z, x) : 99);

export const CLEAR = [[-20, 52, 21], [92, -62, 19], [-108, 62, 20], [8, -78, 18], [118, 58, 21], [-55, -112, 18], [-125, -42, 15], [26, 112, 19], [128, -118, 17], [-60, 115, 15]];
// Trois sites de ponte possibles : le choix compte.
export const NESTS = [
  { x: -98, z: pathZ(-98) + 17, kind: 'sentier', q: .35 },
  { x: 26, z: 112, kind: 'sangliers', q: .2 },
  { x: 118, z: 58, kind: 'calme', q: .95 },
];
export const WALLOW = [44, 130];

function raw(x, z) {
  let h = fbm2(x * .011, z * .011, 4) * 17 + noise2(x * .06, z * .06) * .9;
  h += smooth(150, 250, Math.max(Math.abs(x), Math.abs(z))) * 26;
  const p = dPath(x, z); if (p < 12) h = lerp(fbm2(x * .011, z * .011, 4) * 17 - .5, h, smooth(3, 12, p));
  const s = dStream(x, z), bed = -2.5 - z * .02;
  h = lerp(bed - .9 + .9 * smooth(0, 5, s), h, smooth(4, 30, s));
  return h;
}
const H = new Float32Array(GN * GN);
for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) H[j * GN + i] = raw(-EXT + i * GS, -EXT + j * GS);
export function height(x, z) {
  const u = clamp((x + EXT) / GS, 0, GN - 1.001), v = clamp((z + EXT) / GS, 0, GN - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * GN + i;
  return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + GN] * (1 - a) + H[k + GN + 1] * a) * b;
}
export const waterY = z => -2.5 - z * .02 - .28;
export function normalAt(x, z, e = 1) { const n = new THREE.Vector3(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)); return n.normalize(); }

// ---------- végétation : espèces ----------
// r rayon, h hauteur, b bas du houppier, t rayon du tronc (collision), c abri offert
export const SPECIES = {
  arbousier: { v: [[10, 24, 5.2], [12, 28, 6], [8.5, 19, 4.4]], t: .95, c: .5, k: .16 },
  bruyere: { v: [[6, 20, 3.8], [7.5, 25, 4.8], [5, 15, 3]], t: .7, c: .5, k: .14 },
  lentisque: { v: [[9, 13, 1.6], [11, 15, 2.1], [7.5, 11, 1.4]], t: .8, c: .85, k: .24 },
  myrte: { v: [[6, 11, 1.3], [7, 13, 1.6]], t: .6, c: .85, k: .24 },
  ciste: { v: [[3.6, 6, .2], [4.4, 7.4, .3]], t: 0, c: .9, k: .3 },
  ronce: { v: [[6, 5.6, 0], [7.6, 7, 0]], t: 0, c: 1, k: .4 },
  liege: { v: [[26, 66, 34], [30, 74, 38]], t: 2.5, c: .1, k: .09 },
  cretois: { v: [[3.8, 6.2, .2], [4.6, 7.8, .3]], t: 0, c: .9, k: .3 },
  filaire: { v: [[6.4, 14, 2], [7.8, 17, 2.5]], t: .6, c: .75, k: .2 },
  calicotome: { v: [[6, 10.5, .7], [7, 12.5, .9]], t: .5, c: .9, k: .2 },
  genet: { v: [[3.2, 3.6, .1], [4, 4.6, .1]], t: 0, c: .6, k: .28 },
  lavande: { v: [[2.5, 4.4, .1], [3.1, 5.4, .1]], t: 0, c: .45, k: .22 },
  immortelle: { v: [[2.4, 3.2, .1], [3, 3.9, .1]], t: 0, c: .4, k: .22 },
};
export const shrubs = [], rocks = [], herbs = [];
{
  const R = rng(7), free = (x, z, r, f) => { for (const s of shrubs) { const d = (s.r + r) * f(s); if ((s.x - x) ** 2 + (s.z - z) ** 2 < d * d) return false; } return true; };
  const add = (sp, x, z, vi, s) => { const v = SPECIES[sp].v[vi]; shrubs.push({ sp, vi, x, z, y: height(x, z), s, r: v[0] * s, h: v[1] * s, b: v[2] * s, t: SPECIES[sp].t * s, rot: R() * 6.283, tint: R() }); };
  const inClear = (x, z, r) => CLEAR.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + r) || NESTS.some(c => Math.hypot(c.x - x, c.z - z) < 12 + r);
  let n = 0;
  for (let k = 0; k < 900 && n < 24; k++) { // chênes-lièges
    const x = R.range(-195, 195), z = R.range(-195, 195);
    if (dPath(x, z) < 9 || dStream(x, z) < 12 || inClear(x, z, 4) || !free(x, z, 28, () => .85)) continue;
    add('liege', x, z, R() < .5 ? 0 : 1, R.range(.85, 1.15)); n++;
  }
  for (let k = 0; k < 16000; k++) {
    const x = R.range(-205, 205), z = R.range(-205, 205), p = dPath(x, z), s = dStream(x, z), m = noise2(x * .022 + 5, z * .022), u = R();
    let sp = m > .25 ? (u < .5 ? 'arbousier' : u < .75 ? 'bruyere' : u < .9 ? 'myrte' : 'ciste') : m > -.15 ? (u < .4 ? 'lentisque' : u < .6 ? 'bruyere' : u < .78 ? 'myrte' : 'ciste') : (u < .45 ? 'ciste' : u < .7 ? 'lentisque' : u < .86 ? 'bruyere' : 'arbousier');
    if (s < 22 && u < .35) sp = 'ronce';
    const vs = SPECIES[sp].v, vi = Math.floor(R() * vs.length), sc = R.range(.85, 1.18), r = vs[vi][0] * sc;
    if (p < 3.6 + r * .62 || s < 4.5 + r * .6 || inClear(x, z, r * (sp === 'ciste' ? -.6 : .12))) continue;
    if (!free(x, z, r, o => o.sp === 'liege' ? .28 : (sp === 'ciste' || o.sp === 'ciste' ? .74 : .7))) continue;
    add(sp, x, z, vi, sc);
  }
  for (let k = 0; k < 420; k++) { // granite
    const chaos = R() < .45, c = R.pick([[-40, 8], [62, -20], [-118, 95], [100, 110], [20, -130], [-20, 85]]);
    const x = chaos ? c[0] + R.range(-17, 17) : R.range(-170, 170), z = chaos ? c[1] + R.range(-17, 17) : R.range(-170, 170), s = chaos ? R.range(.8, 4.4) : Math.pow(R(), 3) * 3 + .35;
    if (dPath(x, z) < 4 + s || (dStream(x, z) < 2.2 && s > 1.2) || NESTS.some(n => Math.hypot(n.x - x, n.z - z) < 8 + s)) continue;
    if (rocks.some(o => Math.hypot(o.x - x, o.z - z) < (o.s + s) * .75) || shrubs.some(o => o.t && Math.hypot(o.x - x, o.z - z) < s + o.t)) continue;
    rocks.push({ x, z, y: height(x, z), s, vi: Math.floor(R() * 4), rot: R() * 6.283 });
  }
  // Nuances du peuplement : ciste de Crète par taches, filaire parmi les lentisques, calicotome loin de l'eau.
  const Q = rng(71); for (const s of shrubs) {
    let sp = s.sp; if (sp === 'ciste' && noise2(s.x * .03 + 9, s.z * .03) > .08) sp = 'cretois'; else if (sp === 'lentisque' && Q() < .28) sp = 'filaire'; else if (sp === 'myrte' && dStream(s.x, s.z) > 30 && Q() < .5) sp = 'calicotome'; if (sp === s.sp) continue;
    const V = SPECIES[sp].v, vi = Math.floor(Q() * V.length), v = V[vi], k = clamp(s.r / v[0], .82, 1.15); Object.assign(s, { sp, vi, s: k, r: v[0] * k, h: v[1] * k, b: v[2] * k, t: SPECIES[sp].t * k });
  }
  // sous-arbrisseaux des lisières : lavande, immortelle, genêt de Corse
  for (let k = 0, n = 0; k < 9000 && n < 250; k++) {
    const x = Q.range(-165, 165), z = Q.range(-165, 165), p = dPath(x, z), m = noise2(x * .035 - 4, z * .035 + 8), sp = m > .16 ? 'lavande' : m > -.16 ? (p < 16 || Q() < .5 ? 'immortelle' : 'lavande') : 'genet', V = SPECIES[sp].v, vi = Math.floor(Q() * V.length), v = V[vi], s = Q.range(.85, 1.15), r = v[0] * s;
    if (p < 3 + r * .7 || dStream(x, z) < 10 || NESTS.some(c => Math.hypot(c.x - x, c.z - z) < 11 + r) || CLEAR.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] * .5)) continue;
    if (shrubs.some(o => { const d = (o.sp === 'liege' ? 9 : o.r * .86) + r * .8; return (o.x - x) ** 2 + (o.z - z) ** 2 < d * d; }) || rocks.some(o => Math.hypot(o.x - x, o.z - z) < o.s + r * .6)) continue;
    shrubs.push({ sp, vi, x, z, y: height(x, z), s, r, h: v[1] * s, b: v[2] * s, t: 0, rot: Q() * 6.283, tint: Q() }); n++;
  }
  // grandes herbes à bulbe et à tubercules, une par une : asphodèle, pancrais, urginée
  const herb = (k, n, ok, gap) => { for (let i = 0, c = 0; i < 6000 && c < n; i++) { const x = Q.range(-146, 146), z = Q.range(-146, 146); if (dPath(x, z) < 3.4 || dStream(x, z) < 8 || NESTS.some(o => Math.hypot(o.x - x, o.z - z) < 10) || !ok(x, z) || shrubs.some(o => o.sp !== 'liege' ? Math.hypot(o.x - x, o.z - z) < o.r * .95 + .4 : Math.hypot(o.x - x, o.z - z) < 6) || rocks.some(o => Math.hypot(o.x - x, o.z - z) < o.s + .6) || herbs.some(o => Math.hypot(o.x - x, o.z - z) < gap)) continue; herbs.push({ k, x, z, y: height(x, z), s: Q.range(.8, 1.2), rot: Q() * 6.283 }); c++; } };
  herb('asphodele', 100, (x, z) => noise2(x * .03 + 2, z * .03 - 6) > -.1, 2.4); herb('pancrais', 44, (x, z) => noise2(x * .025 - 8, z * .025) > 0, 2); herb('scille', 40, (x, z) => noise2(x * .03 + 2, z * .03 - 6) < .1, 4);
}
// grille d'accès rapide
const CS = 12, grid = new Map(), key = (i, j) => i * 1000 + j;
const put = (o, r) => { for (let i = Math.floor((o.x - r) / CS); i <= Math.floor((o.x + r) / CS); i++) for (let j = Math.floor((o.z - r) / CS); j <= Math.floor((o.z + r) / CS); j++) { const k = key(i, j); (grid.get(k) || grid.set(k, []).get(k)).push(o); } };
shrubs.forEach((s, i) => { s.id = i; put(s, s.r); }); rocks.forEach(r => { r.rock = true; put(r, r.s + 2); });
const near = (x, z) => grid.get(key(Math.floor(x / CS), Math.floor(z / CS))) || [];

/** Abri végétal au sol, 0 (à découvert) à 1 (fourré). */
export function cover(x, z, burn) {
  let c = 0;
  for (const s of near(x, z)) { if (s.rock || s.dead) continue; const d = Math.hypot(s.x - x, s.z - z); if (d < s.r) c = Math.max(c, SPECIES[s.sp].c * smooth(s.r, s.r * .72, d)); }
  return c;
}
/** Fourré bas : on passe, mais lentement. */
export function thicket(x, z) { let t = 0; for (const s of near(x, z)) if (!s.rock && !s.dead && s.b < .5) { const d = Math.hypot(s.x - x, s.z - z); t = Math.max(t, smooth(s.r, s.r * .5, d)); } return t; }
/** Dalle de granite assez grosse pour s'abriter dessous : celle à portée de r, ou null. */
export const slabs = rocks.filter(r => r.s > 1.7);
export function slab(x, z, r = 1.9) { let b = null, d = 1e9; for (const s of slabs) { const e = Math.hypot(s.x - x, s.z - z) - s.s * .86; if (e < r && e < d) { d = e; b = s; } } return b; }
/** Repousse un cercle hors des troncs et des rochers. */
export function collide(p, rad, big = false) {
  let hit = false;
  for (const s of near(p.x, p.z)) {
    const t = s.rock ? (s.s > .75 ? s.s * .86 : 0) : s.t; if (!t) continue;
    const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), m = t + rad; if (d < m && d > 1e-4) { p.x = s.x + dx / d * m; p.z = s.z + dz / d * m; hit = true; }
  }
  const L = PLAY + (big ? 30 : 0), c = v => clamp(v, -L, L); if (Math.abs(p.x) > L || Math.abs(p.z) > L) hit = true; p.x = c(p.x); p.z = c(p.z);
  return hit;
}
/** Part du soleil direct qui atteint un point : on suit le rayon à travers les houppiers. */
export function sunlight(x, y, z, d) {
  if (d.y < .02) return 0; let tau = 0;
  for (const s of shrubs) {
    if (s.dead) continue;
    const hy = (s.h - s.b) / 2, ox = (x - s.x) / s.r, oy = (y - (s.y + s.b + hy)) / hy, oz = (z - s.z) / s.r, dx = d.x / s.r, dy = d.y / hy, dz = d.z / s.r;
    const a = dx * dx + dy * dy + dz * dz, b = ox * dx + oy * dy + oz * dz, c = ox * ox + oy * oy + oz * oz - 1, q = b * b - a * c; if (q <= 0) continue;
    const r = Math.sqrt(q), t1 = (-b + r) / a; if (t1 <= 0) continue; tau += (t1 - Math.max(0, (-b - r) / a)) * SPECIES[s.sp].k; if (tau > 4) return 0;
  }
  return Math.exp(-tau);
}
/** Vue dégagée entre deux points (pour les passants et les chiens). */
export function sight(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), n = Math.ceil(L / 3); let o = 0;
  for (let i = 1; i < n; i++) { const t = i / n, x = a.x + dx * t, z = a.z + dz * t, y = lerp(a.y, b.y, t); for (const s of near(x, z)) { if (s.dead) continue; const r = s.rock ? s.s : s.r * .85; if ((s.x - x) ** 2 + (s.z - z) ** 2 < r * r && (s.rock ? y < s.y + s.s : y > s.y + s.b && y < s.y + s.h)) { o += s.rock ? .5 : .13; break; } } }
  return Math.exp(-o);
}

// ---------- cartes lues par les shaders ----------
const MN = 512, half = THREE.DataUtils.toHalfFloat;
const hd = new Uint16Array(GN * GN); for (let i = 0; i < hd.length; i++) hd[i] = half(H[i]);
export const heightTex = new THREE.DataTexture(hd, GN, GN, THREE.RedFormat, THREE.HalfFloatType); heightTex.magFilter = heightTex.minFilter = THREE.LinearFilter; heightTex.needsUpdate = true;
// R herbe, G sentier, B humidité, A ombre du couvert / litière
const md = new Uint8Array(MN * MN * 4);
for (let j = 0; j < MN; j++) for (let i = 0; i < MN; i++) {
  const x = -EXT + (i + .5) * 2 * EXT / MN, z = -EXT + (j + .5) * 2 * EXT / MN, p = dPath(x, z), s = dStream(x, z), k = (j * MN + i) * 4; let lit = 0, nest = 0;
  for (const o of near(x, z)) if (!o.rock && o.sp !== 'liege') lit = Math.max(lit, smooth(o.r * 1.1, o.r * .4, Math.hypot(o.x - x, o.z - z)));
  for (const c of NESTS) nest = Math.max(nest, smooth(9, 4, Math.hypot(c.x - x, c.z - z) + noise2(x * .3, z * .3) * 2));
  let g = .74 + .6 * noise2(x * .05 + 3, z * .05) + .35 * noise2(x * .17, z * .17); g *= 1 - .72 * lit; g *= smooth(2.6, 6, p + noise2(x * .35, z * .35)) * smooth(2.6, 5, s) * (1 - nest);
  md[k] = clamp(g) * 255; md[k + 1] = Math.max(smooth(4.4, 2.2, p + noise2(x * .3, z * .3) * 1.1), nest * .9) * 255; md[k + 2] = smooth(15, 2, s) * 255; md[k + 3] = lit * 255;
}
export const mapTex = new THREE.DataTexture(md, MN, MN); mapTex.magFilter = mapTex.minFilter = THREE.LinearFilter; mapTex.needsUpdate = true;
const md0 = md.slice();
/** Couche l'herbe autour des plantes à manger, pour qu'on les voie. */
export function clearGrass(list, r = 1.9) { md.set(md0); const k = 2 * EXT / MN; for (const f of list) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const a = Math.floor((f.x + EXT) / k) + i, b = Math.floor((f.z + EXT) / k) + j, x = -EXT + (a + .5) * k, z = -EXT + (b + .5) * k, d = Math.hypot(x - f.x, z - f.z), q = (b * MN + a) * 4; if (a >= 0 && b >= 0 && a < MN && b < MN) md[q] = Math.min(md[q], md0[q] * smooth(r * .7, r * 1.6, d) + 40 * (1 - smooth(r * .7, r * 1.6, d))); } mapTex.needsUpdate = true; }
export const mapAt = (x, z) => { const i = clamp(Math.floor((x + EXT) / (2 * EXT) * MN), 0, MN - 1), j = clamp(Math.floor((z + EXT) / (2 * EXT) * MN), 0, MN - 1), k = (j * MN + i) * 4; return [md[k] / 255, md[k + 1] / 255, md[k + 2] / 255, md[k + 3] / 255]; };
export const grassAt = (x, z) => { const i = clamp(Math.floor((x + EXT) / (2 * EXT) * MN), 0, MN - 1), j = clamp(Math.floor((z + EXT) / (2 * EXT) * MN), 0, MN - 1); return md[(j * MN + i) * 4] / 255; };
// feu : R brûlé, G chaleur
export const BN = 104; const bd = new Uint8Array(BN * BN * 4);
export const burnTex = new THREE.DataTexture(bd, BN, BN); burnTex.magFilter = burnTex.minFilter = THREE.LinearFilter; burnTex.needsUpdate = true;
export const burnData = bd;

export function groundGeometry() {
  const g = new THREE.BufferGeometry(), p = new Float32Array(GN * GN * 3), n = new Float32Array(GN * GN * 3), ix = new Uint32Array((GN - 1) * (GN - 1) * 6); let q = 0;
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const k = j * GN + i, x = -EXT + i * GS, z = -EXT + j * GS, v = normalAt(x, z, 2); p.set([x, H[k], z], k * 3); n.set([v.x, v.y, v.z], k * 3); if (i < GN - 1 && j < GN - 1) { ix.set([k, k + GN, k + 1, k + 1, k + GN, k + GN + 1], q); q += 6; } }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g;
}
