// Ne dessiner que ce qui se voit : tri des plantes et des pierres dans le champ de la caméra, de la plus proche à la plus lointaine.
import * as THREE from 'three';
import * as W from './world.js';

const FR = new THREE.Frustum(), PM = new THREE.Matrix4(), pos = new THREE.Vector3(), dir = new THREE.Vector3(), p0 = new THREE.Vector3(1e9, 0, 0), d0 = new THREE.Vector3(), PAD = .8;
const inside = (x, y, z, r) => { for (const p of FR.planes) if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -r - PAD) return false; return true; };

/** Troupe d'objets identiques : items = [{ x, y, z, r, m: Matrix4, c?: Color }] ; niveaux = [{ meshes, near, far }] selon la distance rapportée à la taille. */
class Flock {
  constructor(items, levels, shadows, o = {}) { this.items = items; this.levels = levels; this.shadows = shadows; this.max = items.length; this.key = o.key || (d => d); this.buf = []; }
  write(meshes, L) { for (const o of meshes) { if (L.length > o.instanceMatrix.count) L = L.slice(0, o.instanceMatrix.count); const a = o.instanceMatrix.array, c = o.instanceColor?.array; for (let i = 0; i < L.length; i++) { const it = L[i]; a.set(it.m.elements, i * 16); if (c) { c[i * 3] = it.c.r; c[i * 3 + 1] = it.c.g; c[i * 3 + 2] = it.c.b; } } o.userData.n = L.length; if (!o.userData.sh) o.count = L.length; if (L.length) { o.instanceMatrix.needsUpdate = true; if (c) o.instanceColor.needsUpdate = true; } } }
  view(all) {
    const V = this.buf; V.length = 0; for (let i = 0; i < this.max; i++) { const it = this.items[i]; if (all || inside(it.x, it.y, it.z, it.r)) { it.d = Math.hypot(it.x - pos.x, it.y - pos.y, it.z - pos.z); V.push(it); } } V.sort((a, b) => a.d - b.d);
    for (const l of this.levels) this.write(l.meshes, V.filter(it => { const k = this.key(it.d, it); return k >= l.near && k < l.far; }));
  }
  shade(c, X, Y, R) { if (this.shadows) this.write(this.shadows, this.items.slice(0, this.max).filter(it => { const x = it.x - c.x, y = it.y - c.y, z = it.z - c.z; return Math.abs(x * X.x + y * X.y + z * X.z) < R + it.r && Math.abs(x * Y.x + y * Y.y + z * Y.z) < R + it.r; })); }
}
/** Nappe d'herbe rangée par cases : on ne garde que les cases visibles, plus clairsemées au loin, et les touffes que la carte de densité laisse pousser.
 *  o.keep(densités, tirage) : la touffe pousse-t-elle ici ? ; o.ring = [min, max] : couronne utile autour de la tortue ; o.lod = [maillage allégé, distance]. */
class Meadow {
  constructor(o, thin, { keep, ring = [0, 1e9], lod } = {}) {
    this.o = o; this.thin = thin || [1e8, 1e9, 1]; this.keep = keep; this.ring = ring; this.lod = lod; this.k = 1; const g = o.geometry, { n, tile } = g.userData, K = Math.max(1, Math.round(tile / 7)), src = g.attributes.aO.array.slice(0, n * 4), C = [...Array(K * K)].map(() => []); this.cs = tile / K; this.tile = tile; g.userData.src = src;
    for (let i = 0; i < n; i++) C[Math.min(K - 1, Math.floor(src[i * 4] / this.cs)) * K + Math.min(K - 1, Math.floor(src[i * 4 + 1] / this.cs))].push(i);
    this.cells = C.map((L, q) => { const a = new Float32Array(L.length * 4); L.forEach((i, j) => a.set(src.subarray(i * 4, i * 4 + 4), j * 4)); return { a, n: L.length, x: (Math.floor(q / K) + .5) * this.cs, z: (q % K + .5) * this.cs, X: NaN, Z: NaN, f: null, fn: 0 }; }); for (const m of [o, lod?.[0]]) m?.geometry.attributes.aO.setUsage(THREE.DynamicDrawUsage);
  }
  /** Touffes qui poussent vraiment dans la case, à sa place du moment ; gardées en mémoire tant que la case ne change pas de place. */
  grown(c, x, z) {
    if (c.X === x && c.Z === z) return; c.X = x; c.Z = z; const f = c.f ||= new Float32Array(c.a.length), dx = x - c.x, dz = z - c.z; let n = 0;
    for (let i = 0; i < c.n; i++) { const q = i * 4; if (this.keep(W.mapAt(c.a[q] + dx, c.a[q + 1] + dz), c.a[q + 3])) { f[n * 4] = c.a[q]; f[n * 4 + 1] = c.a[q + 1]; f[n * 4 + 2] = c.a[q + 2]; f[n * 4 + 3] = c.a[q + 3]; n++; } } c.fn = n;
  }
  view(ctr, ctn, all) {
    const T = this.tile, V = [], h = this.cs * .72, [r0, r1] = this.ring; if (!this.o.visible) { if (this.lod) this.lod[0].visible = false; return; }
    for (const c of this.cells) { const x = c.x + Math.floor((ctr.x - c.x) / T + .5) * T, z = c.z + Math.floor((ctr.z - c.z) / T + .5) * T, dn = Math.hypot(x - ctn.x, z - ctn.z); if (dn + h < r0 || dn - h > r1) continue; const y = W.height(x, z); if (all || inside(x, y + 1, z, this.cs * .75 + 2)) { const bord = Math.max(Math.abs(x - ctr.x), Math.abs(z - ctr.z)) > T / 2 - this.cs / 2; if (this.keep && !bord) this.grown(c, x, z); V.push([Math.hypot(x - pos.x, y - pos.y, z - pos.z), c, this.keep && !bord]); } }
    V.sort((a, b) => a[0] - b[0]); const [a, b, m] = this.thin, D = this.lod ? this.lod[1] : 1e9; let n = 0, n2 = 0; const A = this.o.geometry.attributes.aO, A2 = this.lod?.[0].geometry.attributes.aO;
    for (const [d, c, k] of V) { const s = k ? c.f : c.a, N = k ? c.fn : c.n, f = this.k * (d < a ? 1 : d > b ? m : 1 + (m - 1) * (d - a) / (b - a)), q = Math.ceil(N * Math.min(1, f)); if (!q) continue; if (d > D) { A2.array.set(s.subarray(0, q * 4), n2 * 4); n2 += q; } else { A.array.set(s.subarray(0, q * 4), n * 4); n += q; } }
    this.o.geometry.instanceCount = n; A.needsUpdate = true; if (A2) { this.lod[0].geometry.instanceCount = n2; this.lod[0].visible = n2 > 0; A2.needsUpdate = true; }
  }
}
export const flocks = [], meadows = [];
export const flock = (...a) => { const f = new Flock(...a); flocks.push(f); return f; }, meadow = (...a) => { const m = new Meadow(...a); meadows.push(m); return m; };
/** Maillage qui ne sert qu'aux ombres : invisible dans l'image, présent dans la carte d'ombres. */
export function shadowOnly(o) { o.castShadow = true; o.receiveShadow = false; o.userData.sh = true; o.userData.n = 0; o.count = 0; o.frustumCulled = false; o.onBeforeShadow = () => { o.count = o.userData.n; }; o.onAfterShadow = () => { o.count = 0; }; return o; }
let dirty = true; export const redo = () => { dirty = true; };
export function view(cam, ctr, ctn, all = false) {
  cam.getWorldPosition(pos); cam.getWorldDirection(dir); if (!dirty && !all && pos.distanceToSquared(p0) < .16 && dir.distanceToSquared(d0) < 1e-4) return false; dirty = all; p0.copy(pos); d0.copy(dir);
  FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const f of flocks) f.view(all); for (const m of meadows) m.view(m.near ? ctn : ctr, ctn, all); return true;
}
export function shade(c, X, Y, R) { for (const f of flocks) f.shade(c, X, Y, R); }
