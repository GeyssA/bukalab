// La tortue d'Hermann (Testudo hermanni hermanni) : dossière à écailles, peau écailleuse, marche, retrait, enfouissement.
import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, damp, noise3, cell3, rng } from './util.js';
import { mesh, smin, ell, cap } from './sdf.js';
import { height, normalAt } from './world.js';

const RX = .7, RZ = .93, H = .78, BASE = .25, EDGE = .83;
// position sur la dossière : a angle (0 = avant), t du sommet (0) au bord (1)
function dome(a, t, out, bump = 0) {
  const g = t * 1.5, s = Math.sin(a), c = Math.cos(a), w = RX * (1 - .07 * c), r = Math.pow(Math.sin(g), .9) + .055 * smooth(.84, 1, t), y = H * Math.pow(Math.cos(g), .7), n = 1 + bump;
  return out.set(s * w * r * n, BASE + y * n - .03 * smooth(.9, 1, t), c * RZ * r * n);
}
// écailles : 5 vertébrales, 4 paires de costales, 25 marginales
const SC = [[0, .7, 1], [0, .36, 1.05], [0, 0, 1.08], [0, -.36, 1.05], [0, -.68, .95]]; for (const s of [-1, 1]) SC.push([s * .5, .47, 1], [s * .58, .1, 1.05], [s * .55, -.28, 1.02], [s * .4, -.59, .9]);
const NM = 25, MW = TAU / NM;
function scute(a, t) { // -> { d: distance au sillon, f: avant/arrière -1..1, c: distance au centre, id, marg }
  if (t > EDGE) { const k = ((a / MW + .5) % NM + NM) % NM, i = Math.floor(k), u = k - i; return { d: Math.min(Math.min(u, 1 - u) * .24, t - EDGE, .12), f: (a > Math.PI ? 1 : -1) * (u - .5) * 2, c: Math.abs(u - .5), id: 20 + i, m: 1, v: (t - EDGE) / (1 - EDGE) }; }
  const x = Math.sin(a) * t, z = Math.cos(a) * t; let b = 9, e = 9, id = 0; SC.forEach((s, i) => { const d = Math.hypot((x - s[0]) * (i < 5 ? 1.18 : 1), z - s[1]) / s[2]; if (d < b) { e = b; b = d; id = i; } else if (d < e) e = d; });
  const s = SC[id]; return { d: Math.min((e - b) * .5, EDGE - t), f: (z - s[1]) / .18, c: b, id, m: 0, x: (x - s[0]) / .22 };
}
function shellGeo() {
  const A = 200, T = 72, P = [], UV = [], I = [], p = new THREE.Vector3();
  for (let j = 0; j <= T; j++) for (let i = 0; i <= A; i++) { const a = i / A * TAU, t = Math.max(.0005, j / T), s = scute(a, t); dome(a, t, p, (smooth(0, .045, s.d) - 1) * .03 + (s.m ? 0 : .018 * (1 - smooth(0, .2, s.c)))); P.push(p.x, p.y, p.z); UV.push(i / A, t); if (i < A && j < T) { const k = j * (A + 1) + i; I.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= T; j++) { const a = j * (A + 1), b = a + A, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } for (let i = 0; i <= A; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}
function shellTex() {
  const w = 512, h = 256, d = new Uint8Array(w * h * 4), hg = new Float32Array(w * h), nd = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const a = (i + .5) / w * TAU, t = (j + .5) / h, s = scute(a, t), x = Math.sin(a) * t, z = Math.cos(a) * t, n = noise3(x * 13 + 3, z * 13, s.id) - .5, n2 = noise3(x * 46, z * 46, 3), k = (j * w + i) * 4;
    const ring = .5 + .5 * Math.sin((s.m ? s.d * 170 : s.d * 150) + n * 2); let bl;
    if (s.m) bl = smooth(.05, .3, s.f + n * .5 - (s.v - .5) * .7) * smooth(1.2, .8, s.f); // triangle noir des marginales
    else { const cent = smooth(.62, .42, Math.hypot(s.x * (s.id < 5 ? .85 : 1.1), s.f * .95 + .05) + n * .5), fr = smooth(.5, .82, s.f + n * .45 + (s.id < 5 ? Math.abs(s.x) * .35 : 0)), sd = s.id < 5 ? smooth(.75, .98, Math.abs(s.x) + n * .4) * .9 : smooth(.8, 1.05, -s.f * .2 + Math.abs(s.x) + n * .4) * .5; bl = Math.max(cent, fr, sd); }
    const y = [lerp(206, 226, n2), lerp(150, 172, n2), lerp(52, 72, n2)], o = lerp(1, .8, ring * .55) * lerp(.86, 1.06, noise3(x * 5, z * 5, 8)), gr = smooth(0, .014, s.d);
    for (let q = 0; q < 3; q++) d[k + q] = clamp(lerp(lerp(y[q] * o, [34, 26, 19][q] * lerp(.8, 1.35, ring), bl), [58, 40, 24][q], 1 - gr), 0, 255); d[k + 3] = 255;
    hg[j * w + i] = ring * .5 * smooth(0, .03, s.d) + gr * 1.6 + n2 * .25;
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4, gx = hg[j * w + (i + 1) % w] - hg[j * w + (i + w - 1) % w], gy = hg[Math.min(h - 1, j + 1) * w + i] - hg[Math.max(0, j - 1) * w + i], f = 1.1, l = Math.hypot(gx * f, gy * f, 1); nd[k] = (-gx * f / l * .5 + .5) * 255; nd[k + 1] = (-gy * f / l * .5 + .5) * 255; nd[k + 2] = (1 / l * .5 + .5) * 255; nd[k + 3] = 255; }
  return [d, nd].map((b, q) => { const t = new THREE.DataTexture(b, w, h); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; if (!q) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; });
}
const scale = (x, y, z, f, k) => { const c = cell3(x * f, y * f, z * f); return [smooth(0, .22, c[0]) * k, c]; };
const skin = (base, dark, f) => (x, y, z) => { const c = cell3(x * f, y * f, z * f), e = smooth(.02, .3, c[0]), v = .8 + c[1] * .4; return base.map((b, i) => lerp(dark[i], b * v, e)); };
let GEO = null;
function geos() {
  if (GEO) return GEO; const g = {}; g.shell = shellGeo(); [g.map, g.nrm] = shellTex();
  // plastron jaune à deux bandes noires
  g.plastron = mesh((x, y, z) => ell(x, y, z, 0, BASE + .01, 0, .63, .13, .86), [-.7, .05, -.95], [.7, .42, .95], .05, (x, y, z) => { const b = smooth(.1, .17, Math.abs(x) + noise3(x * 8, 0, z * 8) * .06) * smooth(.42, .34, Math.abs(x)); return y > BASE + .04 ? [.1, .075, .05] : [lerp(.62, .03, b), lerp(.42, .025, b), lerp(.12, .02, b)]; });
  const hd = (x, y, z) => { const ax = Math.abs(x); let d = smin(ell(x, y, z, 0, .05, .16, .145, .125, .19), ell(x, y, z, 0, .022, .33, .1, .088, .12), .1); d = smin(d, ell(x, y, z, 0, -.03, .25, .105, .06, .17), .05); d = smin(d, ell(x, y, z, 0, .0, .425, .035, .05, .03), .04); d = smin(d, ell(ax, y, z, .098, .105, .275, .05, .03, .065), .04); d = Math.max(d, -(Math.hypot(ax - .128, y - .077, z - .285) - .036)); const mouth = Math.abs(y + .012 - (z - .3) * .1) - .004; if (z > .17) d = Math.max(d, -Math.max(mouth, .085 - z * .12 - ax < 0 ? -.01 : .0)); return d - (scale(x, y, z, 17, .006)[0]); };
  g.head = mesh(hd, [-.2, -.14, -.08], [.2, .22, .5], .0135, (x, y, z) => { const ax = Math.abs(x), c = cell3(x * 17, y * 17, z * 17), e = smooth(.02, .25, c[0]); let k = [lerp(.1, .34 + c[1] * .1, e), lerp(.08, .28 + c[1] * .08, e), lerp(.05, .13, e)]; const top = smooth(.07, .13, y); k = k.map((v, i) => lerp(v, [.1, .085, .05][i], top * .75)); const ch = smooth(.085, .05, Math.hypot((z - .2) * .8, y - .0)) * smooth(.06, .09, ax); k = k.map((v, i) => lerp(v, [.8, .56, .1][i], ch)); const bk = smooth(.375, .41, z); return k.map((v, i) => lerp(v, [.085, .065, .045][i], bk)); });
  g.neck = mesh((x, y, z) => cap(x, y, z, 0, 0, -.42, 0, .02, .1, .15, .105) + .009 * Math.sin(z * 75), [-.2, -.2, -.6], [.2, .2, .24], .026, skin([.2, .16, .085], [.075, .055, .033], 14));
  const claws = (d, x, y, z, n, cx, cy, cz, w, L) => { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - .5 : 0; d = Math.min(d, cap(x, y, z, cx + u * w, cy, cz - Math.abs(u) * .05, cx + u * w * 1.15, cy - .035, cz + L - Math.abs(u) * .06, .021, .005)); } return d; };
  const isClaw = (z, y, z0, y0) => z > z0 && y < y0;
  g.legF = mesh((x, y, z) => { let d = smin(cap(x, y, z, 0, 0, 0, .07, -.16, .09, .135, .12), cap(x * .9, y, z, .065, -.16, .09, .08, -.36, .13, .13, .118), .06); d = Math.max(d, -(y + .43)); return claws(d - scale(x, y, z, 11, .016)[0], x, y, z, 5, .08, -.385, .225, .18, .09); }, [-.17, -.47, -.17], [.28, .17, .37], .023, (x, y, z) => isClaw(z, y, .24, -.33) ? [.2, .15, .1] : (z > .06 ? skin([.46, .31, .1], [.1, .068, .035], 11) : skin([.2, .155, .08], [.07, .05, .03], 11))(x, y, z));
  g.legB = mesh((x, y, z) => { let d = smin(cap(x, y, z, 0, 0, 0, .05, -.18, -.05, .155, .13), cap(x, y, z, .05, -.18, -.05, .06, -.36, .0, .125, .125), .06); d = Math.max(d, -(y + .43)); return claws(d - scale(x, y, z, 11, .014)[0], x, y, z, 4, .06, -.39, .1, .15, .075); }, [-.2, -.47, -.23], [.26, .2, .24], .023, (x, y, z) => isClaw(z, y, .12, -.34) ? [.2, .15, .1] : skin([.22, .17, .085], [.075, .055, .03], 11)(x, y, z));
  g.tail = mesh((x, y, z) => Math.min(cap(x, y, z, 0, 0, 0, 0, -.06, -.17, .06, .028), cap(x, y, z, 0, -.06, -.17, 0, -.075, -.25, .022, .005)), [-.1, -.13, -.28], [.1, .1, .09], .018, (x, y, z) => z < -.18 ? [.24, .18, .11] : [.2, .155, .08]);
  g.eye = new THREE.SphereGeometry(.037, 16, 12); return GEO = g;
}

// ---------- scan photogrammétrique ----------
// « Tortoise » par sproutdemo, CC BY 4.0 (sketchfab.com/3d-models/tortoise-4342335b75384cd6b4c62551f393c2ce).
// Plastron à deux bandes noires continues : Testudo hermanni hermanni. Allégé dans Blender (24 000 triangles).
// Le scan est figé ; on lui pose un squelette léger (tête et cou, 4 pattes, queue) piloté par l'animation existante.
// Les poids suivent la distance mesurée le long de la surface depuis le bout de chaque membre, pour ne pas tirer la carapace.
export const SCAN = { geo: null, map: null, nrm: null, k: 1.62, dz: .15, ok: false };
const JNT = { head: [0, .32, .36], legs: [[.26, .19, .3], [-.26, .19, .3], [.29, .12, -.48], [-.29, .12, -.48]], tail: [0, .13, -.68] };
const YEUX = [[[.0171, .401, .72], [.57, -.05, .81]], [[-.1239, .4057, .6955], [-.84, -.01, .53]]], LACET = .195; // yeux posés sur le scan ; l'animal photographié tournait la tête de 11°
let OEIL = null; function oeil() { // iris brun sombre, pupille noire, cornée brillante
  if (OEIL) return OEIL; const g = new THREE.SphereGeometry(.0275, 28, 28).rotateX(Math.PI / 2), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const a = Math.acos(clamp(p.getZ(i) / .0275, -1, 1)), n = Math.sin(Math.atan2(p.getY(i), p.getX(i)) * 9) * .15 + 1; c.push(...(a < .3 ? [.004, .003, .003] : a < .74 ? [.03 * n, .015 * n, .007 * n] : [.022, .016, .012])); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const lid = (a, b) => new THREE.SphereGeometry(.0296, 22, 10, 0, TAU, 0, a).rotateX(b); return OEIL = [g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .06, envMapIntensity: 1.5 }), lid(1.12, -.1), lid(.8, Math.PI + .1), new THREE.MeshStandardMaterial({ color: 0x2c251d, roughness: .8, envMapIntensity: .2 })]; // paupières
}
const TIPS = { head: [0, .4, .76], legs: [[.5, .04, .56], [-.5, .04, .56], [.48, .05, -.66], [-.48, .05, -.66]], tail: [0, .13, -.8] };
const REACH = { head: [.3, .44], leg: [.3, .42], tail: [.05, .13] }; // poids 1 jusqu'à a, 0 au-delà de b (distance le long de la surface)
function skinWeights(g) {
  const P = g.attributes.position, n = P.count, key = new Map(), id = new Int32Array(n); let m = 0;
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 2000) + ',' + Math.round(P.getY(i) * 2000) + ',' + Math.round(P.getZ(i) * 2000); let j = key.get(k); if (j === undefined) { j = m++; key.set(k, j); } id[i] = j; }
  const X = new Float32Array(m * 3); for (let i = 0; i < n; i++) X.set([P.getX(i), P.getY(i), P.getZ(i)], id[i] * 3);
  const adj = [...Array(m)].map(() => []), I = g.index.array, L = (a, b) => Math.hypot(X[a * 3] - X[b * 3], X[a * 3 + 1] - X[b * 3 + 1], X[a * 3 + 2] - X[b * 3 + 2]);
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = id[I[t + e]], b = id[I[t + (e + 1) % 3]]; if (a !== b) { const l = L(a, b); adj[a].push(b, l); adj[b].push(a, l); } }
  const near = p => { let b = 0, d = 1e9; for (let j = 0; j < m; j++) { const e = Math.hypot(X[j * 3] - p[0], X[j * 3 + 1] - p[1], X[j * 3 + 2] - p[2]); if (e < d) { d = e; b = j; } } return b; };
  const geod = (src, lim) => { const D = new Float64Array(m).fill(1e9), H = [[0, src]]; D[src] = 0; // Dijkstra, tas binaire
    const push = x => { H.push(x); let i = H.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const r = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let s = i; if (a < H.length && H[a][0] < H[s][0]) s = a; if (b < H.length && H[b][0] < H[s][0]) s = b; if (s === i) break; [H[s], H[i]] = [H[i], H[s]]; i = s; } } return r; };
    H.length = 0; push([0, src]); while (H.length) { const [d, u] = pop(); if (d > D[u] || d > lim) continue; const A = adj[u]; for (let k = 0; k < A.length; k += 2) { const v = A[k], e = d + A[k + 1]; if (e < D[v]) { D[v] = e; push([e, v]); } } } return D; };
  const parts = [[TIPS.head, REACH.head], ...TIPS.legs.map(t => [t, REACH.leg]), [TIPS.tail, REACH.tail]], W = parts.map(([t, [a, b]]) => { const D = geod(near(t), b + .05); return Float32Array.from(D, d => 1 - smooth(a, b, d)); });
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const j = id[i], w = W.map(a => a[j]); let s = w.reduce((a, b) => a + b, 0); if (s > 1) { w.forEach((v, k) => w[k] = v / s); s = 1; } const L4 = [[1 - s, 0], ...w.map((v, k) => [v, k + 1])].sort((a, b) => b[0] - a[0]).slice(0, 4), t = L4.reduce((a, b) => a + b[0], 0) || 1; L4.forEach(([v, b], k) => { si[i * 4 + k] = b; sw[i * 4 + k] = v / t; }); }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
}
export function loadScan() {
  const tex = (u, srgb) => new THREE.TextureLoader().loadAsync(u).then(t => { t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }); // UV au format glTF
  const bin = (s, T) => { const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)); return new T(b.buffer); };
  return SCAN.p ||= Promise.all([import('./tortue-scan.js'), tex('img/tortue_couleur.jpg', true), tex('img/tortue_normales.jpg', false)]).then(([D, map, nrm]) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(bin(D.POS, Float32Array), 3)); g.setAttribute('normal', new THREE.BufferAttribute(bin(D.NRM, Int8Array), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(bin(D.UV, Uint16Array), 2, true)); g.setIndex(new THREE.BufferAttribute(bin(D.IDX, Uint16Array), 1));
    skinWeights(g); g.translate(0, 0, SCAN.dz); g.computeBoundingSphere();
    SCAN.geo = g; SCAN.map = map; SCAN.nrm = nrm; SCAN.ok = true; for (const t of LIVE) t.useScan(); return true;
  }).catch(e => { console.warn('scan de tortue indisponible, modèle procédural', e); return false; });
}
const LIVE = new Set();

export class Tortoise {
  constructor(scene, { size = 1, male = false, tint = 0xffffff } = {}) {
    const g = geos(), sh = new THREE.MeshStandardMaterial({ map: g.map, normalMap: g.nrm, normalScale: new THREE.Vector2(.9, .9), roughness: .48, color: tint, envMapIntensity: .5 }), sk = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, color: tint, envMapIntensity: .3 }), ey = new THREE.MeshStandardMaterial({ color: 0x120c07, roughness: .08, envMapIntensity: 1.6 });
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.size = size; this.root.scale.setScalar(size); this.mats = [sh, sk];
    const add = (geo, m, p) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; p.add(o); return o; }, piv = (x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); this.body.add(o); return o; };
    add(g.shell, sh, this.body); add(g.plastron, sk, this.body); this.head = piv(0, .4, .72); add(g.head, sk, this.head); for (const s of [-1, 1]) { const e = add(g.eye, ey, this.head); e.position.set(s * .112, .077, .285); } this.neck = piv(0, .37, .78); add(g.neck, sk, this.neck);
    this.legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([s, f]) => { const p = piv(s * .43, .41, f > 0 ? .55 : -.52); add(f > 0 ? g.legF : g.legB, sk, p).scale.x = s; p.userData = { s, f, ph: s * f > 0 ? 0 : .5, y: .41, z: p.position.z }; return p; });
    this.tail = piv(0, .34, -.86); add(g.tail, sk, this.tail).scale.setScalar(male ? 1.9 : 1); scene.add(this.root); this.male = male; this.tint = tint;
    this.proc = [...this.body.children.flatMap(c => c.isMesh ? [c] : c.children.filter(m => m.isMesh))]; LIVE.add(this); if (SCAN.ok) this.useScan();
    this.pos = new THREE.Vector3(); this.yaw = 0; this.ph = 0; this.speed = 0; this.turn = 0; this.retract = 0; this.dig = 0; this.depth = 0; this.eat = 0; this.look = 0; this.lookY = 0; this.t = Math.random() * 9; this.q = new THREE.Quaternion(); this.n = new THREE.Vector3(0, 1, 0);
  }
  update(dt) {
    this.t += dt; const p = this.pos, y = height(p.x, p.z), n = normalAt(p.x, p.z, .9); this.n.lerp(n, 1 - Math.exp(-9 * dt)).normalize(); p.y = y; this.root.position.set(p.x, y, p.z);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), this.n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw)); this.root.quaternion.copy(q);
    const kz = Math.sqrt(this.size), v = Math.abs(this.speed) + Math.abs(this.turn) * .5 * this.size, x = v / kz, mv = clamp(x / 1.6) * lerp(.82, 1, smooth(.3, .8, this.size)), dg = this.dig; this.cad = 3.3 * (1 - Math.exp(-x / 5.4)) * lerp(1.22, 1, smooth(.3, .8, this.size)); this.ph += dt * this.cad * (this.allure > 1 ? .45 : 1) * Math.sign(this.speed || 1); const r = this.retract, D = this.depth, br = Math.sin(this.t * 1.7) * .008;
    this.body.position.y = -.17 * r - D * .82 + mv * .022 * Math.sin(this.ph * TAU * 2) + br + (dg ? Math.sin(this.t * 17) * .018 : 0); this.body.rotation.set((dg ? .13 * (1 - D) + Math.sin(this.t * 9) * .035 : 0) + mv * .012 * Math.sin(this.ph * TAU * 2 + 1), (dg ? Math.sin(this.t * 8.5) * .06 : 0), mv * .035 * Math.sin(this.ph * TAU));
    for (const l of this.legs) {
      const { s, f, ph, z } = l.userData, a = ((this.ph + ph) % 1 + 1) % 1, w = clamp((a - .7) / .3), sw = (a < .7 ? 1 - a / .35 : -1 + 2 * w * w * (3 - 2 * w)) * .68 * mv, up = Math.sin(Math.PI * w) * .13 * mv, // appui long et régulier, reprise rapide patte levée
        dd = dg ? Math.sin(this.t * 17 + (s > 0 ? 0 : Math.PI)) : 0;
      l.rotation.set(-sw * 1 + dd * .6 - r * (f > 0 ? 1.15 : -.9), r * s * (f > 0 ? -.95 : .7) + (f > 0 ? s * .12 : s * -.15), s * .13 * (1 - r)); l.position.set(s * (.43 - r * .14), .41 + up + r * .06, z - r * f * .12);
    }
    const eb = this.eat > 0 ? Math.sin(this.eat * 15) : 0, hx = this.eat > 0 ? .34 + eb * .12 : Math.sin(this.t * .9) * .05 - .05 - this.lookY; this.head.position.set(0, lerp(.41, .37, r) - (this.eat > 0 ? .1 : 0) + mv * .015 * Math.sin(this.ph * TAU * 2 + .7), lerp(.82 + (this.eat > 0 ? .1 + eb * .05 : 0) + (dg ? -.14 : 0), .42, r)); this.head.rotation.set(hx * (1 - r), (this.look + Math.sin(this.t * .43) * .16 * (1 - mv)) * (1 - r), 0);
    this.neck.position.copy(this.head.position); this.neck.position.y -= .005; this.neck.rotation.set(this.eat > 0 ? .25 : -.04, this.head.rotation.y * .5, 0); this.tail.rotation.y = Math.sin(this.ph * TAU) * .25 * mv; this.drive();
  }
  /** Remplace le modèle procédural par le scan, animé par un squelette calé sur les mêmes pivots. */
  useScan() {
    if (this.scan) return; const mt = new THREE.MeshStandardMaterial({ map: SCAN.map, normalMap: SCAN.nrm, normalScale: new THREE.Vector2(.8, -.8), roughness: .52, color: new THREE.Color(this.tint).multiply(new THREE.Color(1.3, 1.12, .78)), envMapIntensity: .2, emissive: new THREE.Color(.085, .07, .05), emissiveMap: SCAN.map }); this.skin = mt; // réchauffe le jaune du scan, éclairé en lumière neutre
    const sm = new THREE.SkinnedMesh(SCAN.geo, mt); sm.scale.setScalar(SCAN.k); sm.castShadow = sm.receiveShadow = true; sm.frustumCulled = false;
    const B = p => { const b = new THREE.Bone(); b.position.set(p[0], p[1], p[2] + SCAN.dz); return b; }, root = new THREE.Bone(), hb = B(JNT.head), lb = JNT.legs.map(B), tb = B(JNT.tail);
    root.add(hb, ...lb, tb); sm.add(root); this.body.add(sm); sm.updateMatrixWorld(true); sm.bind(new THREE.Skeleton([root, hb, ...lb, tb]));
    for (const [p, n] of YEUX) { const E = oeil(), o = new THREE.Mesh(E[0], E[1]), d = new THREE.Vector3(...n).normalize(); o.position.set(p[0], p[1], p[2]).sub(new THREE.Vector3(...JNT.head)).addScaledVector(d, -.0175); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); o.add(new THREE.Mesh(E[2], E[4]), new THREE.Mesh(E[3], E[4])); hb.add(o); }
    if (this.male) tb.scale.setScalar(1.7);
    this.scan = { sm, hb, lb, tb, j0: [hb, ...lb, tb].map(b => b.position.clone()) }; this.proc.forEach(m => m.visible = false); this.mats = [mt];
  }
  drive() { // recopie les pivots procéduraux sur les os du scan
    const s = this.scan, k = 1 / SCAN.k, r = this.retract; if (!s) return; const q = new THREE.Quaternion(), q0 = new THREE.Quaternion(), e = new THREE.Euler();
    const yg = 1 - smooth(.45, .8, this.size); s.hb.scale.setScalar(1 + .3 * yg); s.sm.scale.set(SCAN.k * (1 + .05 * yg), SCAN.k * (1 + .1 * yg), SCAN.k * (1 - .07 * yg)); // nouveau-né : carapace ronde et haute, grosse tête
    s.hb.position.copy(s.j0[0]).add(new THREE.Vector3(0, (this.head.position.y - .41) * k, (this.head.position.z - .82) * k * 1.25)); s.hb.rotation.set(this.head.rotation.x * .8 + .05, this.head.rotation.y + LACET, 0);
    this.legs.forEach((l, i) => { const { s: sg, f } = l.userData, b = s.lb[i]; q.copy(l.quaternion); q0.setFromEuler(e.set(0, f > 0 ? sg * .12 : sg * -.15, sg * .13)); b.quaternion.copy(q).multiply(q0.invert()); const amp = .55; b.quaternion.slerp(new THREE.Quaternion(), 1 - amp * (1 - r) - r * .7); b.position.copy(s.j0[i + 1]).add(new THREE.Vector3((l.position.x - sg * .43) * k, (l.position.y - .41) * k * .6, (l.position.z - l.userData.z) * k)); });
    s.tb.rotation.set(0, this.tail.rotation.y, 0);
  }
  remove() { this.root.removeFromParent(); LIVE.delete(this); }
}
