// Modelage organique : on décrit un volume par une fonction de distance, puis on en tire un maillage lisse (surface nets).
import * as THREE from 'three';
import { clamp } from './util.js';

export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.hypot(a, b, c), k1 = Math.hypot(a / rx, b / ry, c / rz); return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
export const cap = (x, y, z, ax, ay, az, bx, by, bz, ra, rb = ra) => { const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)); return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - (ra + (rb - ra) * t); };
export const box = (x, y, z, cx, cy, cz, hx, hy, hz, r) => { const a = Math.abs(x - cx) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; };

const C8 = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E12 = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
export function mesh(f, mn, mx, step, color) {
  const nx = Math.ceil((mx[0] - mn[0]) / step) + 1, ny = Math.ceil((mx[1] - mn[1]) / step) + 1, nz = Math.ceil((mx[2] - mn[2]) / step) + 1;
  const V = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => (k * ny + j) * nx + i, pos = [], idx = [], v = new Float32Array(8);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[at(i, j, k)] = f(mn[0] + i * step, mn[1] + j * step, mn[2] + k * step);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { const c = C8[q]; v[q] = V[at(i + c[0], j + c[1], k + c[2])]; if (v[q] < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E12) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]), A = C8[a], B = C8[b]; x += A[0] + (B[0] - A[0]) * t; y += A[1] + (B[1] - A[1]) * t; z += A[2] + (B[2] - A[2]) * t; n++; }
    id[at(i, j, k)] = pos.length / 3; pos.push(mn[0] + (i + x / n) * step, mn[1] + (j + y / n) * step, mn[2] + (k + z / n) * step);
  }
  const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (s) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = V[at(i, j, k)] < 0;
    if (a !== (V[at(i + 1, j, k)] < 0)) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], a);
    if (a !== (V[at(i, j + 1, k)] < 0)) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], a);
    if (a !== (V[at(i, j, k + 1)] < 0)) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], a);
  }
  const N = new Float32Array(pos.length), col = new Float32Array(pos.length), e = step * .5;
  for (let q = 0; q < pos.length; q += 3) {
    const x = pos[q], y = pos[q + 1], z = pos[q + 2]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l; N[q] = a; N[q + 1] = b; N[q + 2] = c;
    const k = color ? color(x, y, z, a, b, c) : [1, 1, 1]; col[q] = k[0]; col[q + 1] = k[1]; col[q + 2] = k[2];
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); return g;
}

/** Pelage : fines mèches couchées le long du corps, plantées sur un maillage. */
export function fur(g, { n, len, w = .03, dir = [0, -.35, -1], jitter = .35, keep, shade = .75, lift = .45, rand }) {
  const p = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, P = [], Q = [], K = [], v = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3();
  // racines tirées au hasard sur les faces, au prorata de leur surface : pas d'alignement sur la grille du maillage
  const I = g.index?.array, F = I ? I.length / 3 : p.count / 3, cum = new Float32Array(F), id = (f, j) => I ? I[f * 3 + j] : f * 3 + j, A = new THREE.Vector3(), B = new THREE.Vector3(), O = new THREE.Vector3(); let tot = 0;
  for (let f = 0; f < F; f++) { O.fromBufferAttribute(p, id(f, 0)); A.fromBufferAttribute(p, id(f, 1)).sub(O); B.fromBufferAttribute(p, id(f, 2)).sub(O); cum[f] = tot += A.cross(B).length(); }
  for (let i = 0; i < n; i++) {
    const q = rand() * tot; let lo = 0, hi = F - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < q) lo = m + 1; else hi = m; } let b1 = rand(), b2 = rand(); if (b1 + b2 > 1) { b1 = 1 - b1; b2 = 1 - b2; } const k = id(lo, 0), k1 = id(lo, 1), k2 = id(lo, 2), mixv = a => { const u = 1 - b1 - b2; return [a.getX(k) * u + a.getX(k1) * b1 + a.getX(k2) * b2, a.getY(k) * u + a.getY(k1) * b1 + a.getY(k2) * b2, a.getZ(k) * u + a.getZ(k1) * b1 + a.getZ(k2) * b2]; }, [x, y, z] = mixv(p); if (keep && !keep(x, y, z)) continue;
    v.set(...mixv(N)).normalize(); d.set(dir[0] + (rand() - .5) * jitter, dir[1] + (rand() - .5) * jitter, dir[2] + (rand() - .5) * jitter); d.addScaledVector(v, lift - d.dot(v) * .8).normalize(); s.crossVectors(d, v).normalize();
    const L = (typeof len === 'function' ? len(x, y, z) : len) * (.6 + rand() * .7), a = w * (.7 + rand() * .6), m = shade + rand() * (1.5 - shade), r = C.getX(k) * m, gg = C.getY(k) * m, b = C.getZ(k) * m;
    P.push(x - s.x * a, y - s.y * a, z - s.z * a, x + s.x * a, y + s.y * a, z + s.z * a, x + d.x * L, y + d.y * L, z + d.z * L);
    for (let t = 0; t < 3; t++) { const u = t === 2 ? 1.35 : .9; Q.push(v.x, v.y, v.z); K.push(r * u, gg * u, b * u); }
  }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return h;
}
