// Petits outils mathématiques partagés.
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrapA = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export function rng(seed) {
  let s = seed >>> 0;
  const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.range = (a, b) => a + (b - a) * r();
  r.pick = a => a[Math.floor(r() * a.length)];
  return r;
}
const P = new Uint8Array(512); { const r = rng(20261215), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1));[p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
const G2 = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];
export function noise2(x, y) { // Perlin 2D, environ [-1, 1]
  const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, a = X & 255, b = Y & 255;
  const g = (i, j, dx, dy) => { const v = G2[P[P[(a + i) & 255] + ((b + j) & 255)] & 7]; return v[0] * dx + v[1] * dy; };
  const u = fade(fx), v = fade(fy);
  return 1.5 * lerp(lerp(g(0, 0, fx, fy), g(1, 0, fx - 1, fy), u), lerp(g(0, 1, fx, fy - 1), g(1, 1, fx - 1, fy - 1), u), v);
}
export function fbm2(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise2(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= .5; } return s; }
export function noise3(x, y, z) { // bruit de valeur 3D, [0, 1]
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = fade(x - X), v = fade(y - Y), w = fade(z - Z);
  const h = (i, j, k) => P[P[P[(X + i) & 255] + ((Y + j) & 255)] + ((Z + k) & 255)] / 255;
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
export function cell3(x, y, z) { // Worley 3D : distance au bord de cellule et identifiant
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = 9, b = 9, id = 0;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
    const h = P[P[P[(X + i) & 255] + ((Y + j) & 255)] + ((Z + k) & 255)], px = X + i + P[h] / 255, py = Y + j + P[h + 37] / 255, pz = Z + k + P[h + 91] / 255;
    const d = Math.hypot(px - x, py - y, pz - z); if (d < a) { b = a; a = d; id = h; } else if (d < b) b = d;
  }
  return [b - a, id / 255];
}
