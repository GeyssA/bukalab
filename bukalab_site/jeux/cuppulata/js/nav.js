// Aller là où l'on clique : grille de passage, A* sur 8 voisins, lissage par lignes de vue,
// et lecture de la scène sous le curseur (sol, buissons, plantes, bêtes).
import * as THREE from 'three';
import * as W from './world.js';
import { clamp } from './util.js';

const C = 1.5, L = W.PLAY - .5, N = Math.ceil(2 * L / C), M = N * N, cost = new Float32Array(M);
const cell = v => clamp(Math.floor((v + L) / C), 0, N - 1), idx = (x, z) => cell(x) + cell(z) * N, cx = i => (i % N + .5) * C - L, cz = i => (Math.floor(i / N) + .5) * C - L;
const q = { x: 0, z: 0 }, free = (x, z, r) => { q.x = x; q.z = z; return !W.collide(q, r) && Math.abs(x) < L && Math.abs(z) < L; };
/** Coût de passage de chaque case : 0 = bloqué (tronc, rocher), plus cher dans les fourrés et l'eau. */
export function bake() { for (let i = 0; i < M; i++) { const x = cx(i), z = cz(i); cost[i] = free(x, z, .7) ? 1 + W.thicket(x, z) * .8 + (W.dStream(x, z) < 4.2 ? 1.4 : 0) : 0; } }
/** Le segment a→b est-il praticable pour un disque de rayon r ? */
export function clear(a, b, r = .7) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .45); for (let k = 1; k <= n; k++) { const t = k / n; if (!free(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, r)) return false; } return true; }
/** Point libre le plus proche (pour un clic sur un tronc ou un rocher). */
export function settle(p, r = .7) { const o = { x: clamp(p.x, -L, L), z: clamp(p.z, -L, L) }; W.collide(o, r); W.collide(o, r); return o; }

const G = new Float32Array(M), from = new Int32Array(M), seen = new Uint32Array(M), shut = new Uint32Array(M); let gen = 0;
const heap = [], push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } }, pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top[1]; };
const D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
/** Chemin de a vers b : liste de points, ou null si b est hors d'atteinte. */
export function route(a, b, r = .7) {
  b = settle(b, r); if (clear(a, b, r)) return [b];
  const s = idx(a.x, a.z); let g = idx(b.x, b.z);
  if (!cost[g]) { let best = -1, bd = 1e9; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const k = g + i + j * N; if (k >= 0 && k < M && cost[k] && i * i + j * j < bd) { bd = i * i + j * j; best = k; } } if (best < 0) return null; g = best; b = { x: cx(g), z: cz(g) }; }
  gen++; heap.length = 0; G[s] = 0; seen[s] = gen; from[s] = -1; push(s, 0); const gx = g % N, gz = Math.floor(g / N); let n = 0, found = false;
  while (heap.length && n++ < 30000) {
    const i = pop(); if (shut[i] === gen) continue; shut[i] = gen; if (i === g) { found = true; break; } const ix = i % N, iz = Math.floor(i / N);
    for (const [dx, dz, w] of D8) { const x = ix + dx, z = iz + dz; if (x < 0 || z < 0 || x >= N || z >= N) continue; const k = x + z * N; if (!cost[k] && k !== g || shut[k] === gen) continue; if (dx && dz && (!cost[ix + dx + iz * N] || !cost[ix + (iz + dz) * N])) continue; const v = G[i] + w * C * (cost[k] || 1); if (seen[k] !== gen || v < G[k]) { seen[k] = gen; G[k] = v; from[k] = i; const hx = Math.abs(x - gx), hz = Math.abs(z - gz); push(k, v + C * (Math.max(hx, hz) + .414 * Math.min(hx, hz))); } }
  }
  if (!found) return null; const pts = []; for (let i = g; i >= 0 && i !== s; i = from[i]) pts.push({ x: cx(i), z: cz(i) }); pts.reverse(); pts[pts.length - 1] = b;
  // lissage : on saute jusqu'au point le plus lointain encore en vue
  const out = []; let cur = a, k = 0; while (k < pts.length) { let j = Math.min(pts.length - 1, k + 14); while (j > k && !clear(cur, pts[j], r)) j--; out.push(pts[j]); cur = pts[j]; k = j + 1; }
  return out;
}

// ---------- ce qu'il y a sous le curseur ----------
const _o = new THREE.Vector3(), _d = new THREE.Vector3();
export function ray(camera, nx, ny) { camera.updateMatrixWorld(); _o.setFromMatrixPosition(camera.matrixWorld); _d.set(nx, ny, .5).unproject(camera).sub(_o).normalize(); return { o: _o.clone(), d: _d.clone() }; }
/** Premier point où le rayon touche le relief (jusqu'à 240 unités). */
export function ground({ o, d }) {
  let t = .5, prev = o.y - W.height(o.x, o.z); for (; t < 240; t += Math.max(.25, t * .03)) { const y = o.y + d.y * t, h = y - W.height(o.x + d.x * t, o.z + d.z * t); if (h < 0) { let a = t - Math.max(.25, t * .03), b = t; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (o.y + d.y * m - W.height(o.x + d.x * m, o.z + d.z * m) < 0) b = m; else a = m; } t = b; return { t, x: o.x + d.x * t, z: o.z + d.z * t }; } prev = h; }
  return null;
}
/** Distance au plus près entre le rayon et un point : [t, écart]. */
export function near({ o, d }, x, y, z) { const t = (x - o.x) * d.x + (y - o.y) * d.y + (z - o.z) * d.z, px = o.x + d.x * t - x, py = o.y + d.y * t - y, pz = o.z + d.z * t - z; return [t, Math.hypot(px, py, pz)]; }
/** Entrée du rayon dans un ellipsoïde (centre c, demi-axes a horizontal, b vertical) ; -1 si raté ou si l'on est dedans. */
export function ellipsoid({ o, d }, x, y, z, a, b) { const ox = (o.x - x) / a, oy = (o.y - y) / b, oz = (o.z - z) / a, dx = d.x / a, dy = d.y / b, dz = d.z / a, A = dx * dx + dy * dy + dz * dz, B = ox * dx + oy * dy + oz * dz, Cc = ox * ox + oy * oy + oz * oz - 1, D = B * B - A * Cc; if (D < 0 || Cc < 0) return -1; const t = (-B - Math.sqrt(D)) / A; return t > 0 ? t : -1; }
/** Distance entre le rayon et un segment vertical (tige, hampe). */
export function stalk(R, x, y0, y1, z) { const { o, d } = R, h = Math.hypot(d.x, d.z) || 1e-6, t = ((x - o.x) * d.x + (z - o.z) * d.z) / (h * h), y = o.y + d.y * t; if (t < 0 || y < y0 || y > y1) return [t, 1e9]; return [t, Math.hypot(o.x + d.x * t - x, o.z + d.z * t - z)]; }
