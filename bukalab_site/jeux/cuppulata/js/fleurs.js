// Douze fleurs des pelouses et des sous-bois du maquis, modelées pétale par pétale. 1 unité = 10 cm ; hauteurs forcées d'environ un tiers pour rester lisibles.
import * as THREE from 'three';
import { TAU, rng, lerp, clamp, smooth } from './util.js';
import { LeafGeo, VEINS } from './leafgeo.js';
import { patch, U } from './plants.js';
import { flock, redo } from './cull.js';
import * as W from './world.js';

const LONG = t => Math.pow(Math.sin(Math.PI * clamp(.06 + t * .92)), .7), OV = (w, a = .62) => t => w * Math.pow(Math.sin(Math.PI * Math.pow(clamp(.05 + t * .93), a)), .75), LIN = w => t => w * Math.pow(1 - t, .5) + .002;
const G1 = [.09, .19, .05], G2 = [.22, .37, .11], TIGE = [.2, .27, .1], TIGE2 = [.3, .36, .16];
const up = (a, h, s) => [Math.cos(a) * s, h, Math.sin(a) * s];
/** Tige légèrement arquée, renvoie le sommet. */
function arc(g, a, h, s, r0, c0 = TIGE, c1 = TIGE2, n = 3, o = [0, 0, 0]) { let p = o; for (let i = 1; i <= n; i++) { const t = i / n, q = [o[0] + Math.cos(a) * s * t * t, o[1] + h * (t * 1.08 - .08 * t * t), o[2] + Math.sin(a) * s * t * t]; g.stick(p, q, lerp(r0, r0 * .7, (i - 1) / n), lerp(r0, r0 * .7, t), c0.map((v, k) => lerp(v, c1[k], (i - 1) / n)), c0.map((v, k) => lerp(v, c1[k], t)), 4); p = q; } return p; }
const tilt = (a, k = .5) => [Math.cos(a) * k, 1, Math.sin(a) * k];

/** Chaque fleur : (géométrie, tirage, léger). « Léger » sert au-delà de deux ou trois mètres. */
const F = {
  paquerette: (g, r, L) => { // Bellis
    if (!L) for (let i = 0; i < 9; i++) g.strip([0, .02, 0], i * 2.4, r.range(.1, .5), r.range(.35, .55), t => .02 + .075 * Math.pow(t, 1.6) * (1 - smooth(.9, 1, t) * .7), .5, G1, G2, 5, .2);
    for (let i = 0; i < (L ? 3 : 4); i++) { const a = i * 1.9 + r(), p = arc(g, a, r.range(.75, 1.2), r.range(.1, .3), .018, [.24, .3, .13], [.36, .38, .2], L ? 1 : 3), x = tilt(a, .35); g.corolle(p, x, L ? 9 : 21, .17, LIN(L ? .035 : .018), .1, -.25, [.96, .95, .9], r() < .4 ? [.95, .74, .8] : [.97, .96, .93], r(), L ? 1 : 3); g.ball(p[0] + x[0] * .02, p[1] + .025, p[2] + x[2] * .02, .062, [.92, .62, .06], .5, L ? 5 : 9, .62); }
  },
  romulee: (g, r, L) => { // Romulea
    for (let i = 0; i < (L ? 5 : 10); i++) g.strip([0, 0, 0], i * 2.4, r.range(.9, 1.4), r.range(.8, 1.3), LIN(.012), r.range(.5, 1.2), G1, G2, L ? 3 : 6, .1);
    for (let i = 0; i < 2; i++) { const a = i * 2.7 + r(), p = arc(g, a, r.range(.6, .85), .14, .018, TIGE, TIGE2, L ? 1 : 3); g.corolle(p, tilt(a, .4), 6, .3, OV(.05, .8), .95, -.75, [.85, .72, .2], [.42, .22, .6], r(), L ? 2 : 6); if (!L) { g.stick(p, [p[0], p[1] + .17, p[2]], .012, .02, [.9, .75, .15], [.95, .7, .1], 4); } }
  },
  anemone: (g, r, L) => { // Anemone hortensis
    for (let i = 0; i < (L ? 4 : 7); i++) { const a = i * 2.4 + r(); for (const d of [-.45, 0, .45]) g.strip(up(a, .03, .02), a + d, r.range(.25, .7), r.range(.45, .7), t => .03 * LONG(t) * (1 + .5 * Math.sin(t * 14)), .5, G1, G2, L ? 2 : 6, .15); }
    for (let i = 0; i < 2; i++) { const a = i * 2.9 + .4, p = arc(g, a, r.range(1.7, 2.3), .22, .024, [.3, .22, .14], TIGE2, L ? 1 : 4); if (!L) for (let k = 0; k < 3; k++) g.strip([p[0] * .72, p[1] * .78, p[2] * .72], k * 2.1, .5, .24, OV(.028), .4, G1, G2, 3); g.corolle(p, tilt(a, .45), L ? 8 : 14, .34, OV(.042, .9), .16, -.12, [.86, .66, .82], [.74, .36, .66], r(), L ? 1 : 5); g.ball(p[0], p[1] + .035, p[2], .062, [.03, .025, .09], .5, L ? 5 : 9, .8); if (!L) for (let k = 0; k < 20; k++) { const b = k / 20 * TAU, q = [p[0] + Math.cos(b) * .1, p[1] + .075, p[2] + Math.sin(b) * .1]; g.stick(p, q, .004, .004, [.16, .12, .34], [.16, .12, .34], 3); g.ball(q[0], q[1], q[2], .014, [.07, .06, .2], .5, 4); } }
  },
  cyclamen: (g, r, L) => cyclamen(g, r, L, 6, [.84, .1, .38], [.9, .28, .52], 1.35), // C. repandum, printemps
  cyclamen2: (g, r, L) => cyclamen(g, r, L, 2, [.85, .35, .55], [.94, .62, .74], 1.05), // C. hederifolium, automne : fleurit presque sans feuilles
  serapias: (g, r, L) => { // Serapias
    for (let i = 0; i < 6; i++) g.strip([0, 0, 0], i * 2.4, r.range(.8, 1.25), r.range(.9, 1.4), LIN(.045), .7, G1, G2, L ? 3 : 7, .5); const p = arc(g, .5, 2.2, .1, .035, TIGE, [.34, .3, .2], 3);
    for (let i = 0; i < 5; i++) { const y = 1.35 + i * .22, a = i * 2.2, o = [p[0] * y / 2.2, y, p[2] * y / 2.2], d = up(a, .1, 1); g.strip([o[0], o[1], o[2]], Math.PI / 2 - a, .9, .34, OV(.05), .7, [.42, .3, .34], [.6, .42, .48], L ? 2 : 5, .5); g.strip([o[0] + d[0] * .12, o[1] + .12, o[2] + d[2] * .12], Math.PI / 2 - a, -.1, .32, OV(.066, .7), 1.5, [.22, .02, .04], [.6, .16, .13], L ? 3 : 7, -.2); }
  },
  tuberaire: (g, r, L) => { // Tuberaria guttata : cinq pétales jaunes tachés de brun à la base
    if (!L) for (let i = 0; i < 6; i++) g.strip([0, .01, 0], i * 2.4, r.range(.1, .6), r.range(.3, .5), OV(.055), .5, G1, G2, 5, .2);
    for (let i = 0; i < (L ? 3 : 5); i++) { const a = i * 1.37 + r() * .5, p = arc(g, a, r.range(1, 1.8), r.range(.15, .45), .014, [.32, .22, .12], [.4, .32, .18], L ? 1 : 3), x = tilt(a, .5); g.corolle(p, x, 5, .155, t => .012 + .085 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t * .94), 1.25) * .72 + .12), .9), .2, -.2, [.86, .62, .05], [.97, .83, .16], r(), L ? 2 : 5); if (!L) { g.corolle([p[0], p[1] + .008, p[2]], x, 5, .06, t => .02 * (1 - t * .3), .24, 0, [.1, .02, .015], [.2, .05, .03], .0, 2); for (let k = 0; k < 9; k++) { const b = k * 2.4; g.stick(p, [p[0] + Math.cos(b) * .035, p[1] + .06, p[2] + Math.sin(b) * .035], .004, .009, [.9, .6, .05], [.95, .62, .05], 3); } } }
  },
  lievre: (g, r, L) => { // Lagurus ovatus : épis blancs soyeux
    for (let i = 0; i < (L ? 4 : 9); i++) g.strip([0, 0, 0], i * 2.4, r.range(.9, 1.35), r.range(.6, 1), LIN(.018), .9, [.16, .24, .09], [.34, .4, .18], L ? 2 : 5, .3);
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(), p = arc(g, a, r.range(1.15, 1.7), r.range(.12, .35), .012, [.35, .34, .18], [.5, .46, .28], L ? 1 : 3); g.ball(p[0], p[1] + .13, p[2], .075, [.72, .66, .56], .5, L ? 5 : 8, 1.9); if (!L) for (let k = 0; k < 80; k++) { const y = k / 80, b = k * 2.4, w = .075 * Math.sin(Math.PI * clamp(.1 + y * .85)), o = [p[0] + Math.cos(b) * w, p[1] + y * .27, p[2] + Math.sin(b) * w]; g.stick(o, [o[0] + Math.cos(b) * .055, o[1] + .085, o[2] + Math.sin(b) * .055], .0035, .001, [.8, .75, .66], [.94, .91, .86], 3); } }
  },
  briza: (g, r, L) => { // Briza maxima : épillets pendants
    for (let i = 0; i < (L ? 3 : 7); i++) g.strip([0, 0, 0], i * 2.4, r.range(1, 1.4), r.range(1, 1.7), LIN(.018), .8, G1, G2, L ? 2 : 6, .3);
    for (let i = 0; i < 2; i++) { const a = i * 2.6 + r(), p = arc(g, a, r.range(2.3, 3), .35, .013, [.4, .4, .2], [.55, .5, .3], L ? 2 : 5); for (let k = 0; k < 5; k++) { const b = a + (k - 2) * .55, d = .22 + .1 * (k % 3), q = [p[0] + Math.cos(b) * d, p[1] - .05 - k * .09, p[2] + Math.sin(b) * d], m = [(p[0] + q[0]) / 2, p[1] + .05, (p[2] + q[2]) / 2]; g.stick(p, m, .005, .004, [.6, .54, .34]); g.stick(m, q, .004, .003, [.6, .54, .34]); if (L) g.ball(q[0], q[1] - .1, q[2], .062, [.68, .6, .38], .5, 5, 1.7); else for (let s = 0; s < 8; s++) { const y = q[1] - s * .027, w = .075 * Math.sin(Math.PI * clamp(.22 + s / 8 * .72)); for (const e of [-1, 1]) g.strip([q[0], y, q[2]], b + Math.PI / 2 * e + (s % 2) * .3, -.35, w * 1.25, OV(.032, .7), .9, [.42, .36, .16], [.83, .77, .58], 3, .5); } } }
  },
  carline: (g, r, L) => { // Carlina corymbosa
    const p0 = arc(g, .4, 1.5, .08, .035, [.42, .34, .2], [.5, .42, .24], 2); for (let i = 0; i < (L ? 7 : 16); i++) { const y = r.range(.15, 1.6); g.strip([p0[0] * y / 1.5, y, p0[2] * y / 1.5], i * 2.4, r.range(.1, .7), r.range(.35, .6), t => .05 * LONG(t) * (1 + .7 * Math.sin(t * 21)), .5, [.3, .27, .13], [.58, .5, .28], L ? 2 : 7, .3); }
    for (let i = 0; i < 3; i++) { const a = i * 2.1, p = arc(g, a, r.range(.4, .9), .34, .022, [.5, .42, .24], [.5, .42, .24], 2, p0), x = tilt(a, .3); g.corolle(p, x, L ? 7 : 15, .26, LIN(.018), .5, -.5, [.4, .34, .16], [.62, .52, .28], r(), L ? 1 : 3); g.corolle([p[0], p[1] + .04, p[2]], x, L ? 9 : 24, .19, LIN(.014), .22, -.1, [.75, .55, .12], [.93, .76, .3], r(), L ? 1 : 3); g.ball(p[0], p[1] + .05, p[2], .085, [.62, .42, .09], .5, L ? 5 : 9, .55); }
  },
  prospero: (g, r, L) => { // Prospero autumnale
    for (let i = 0; i < 3; i++) { const a = i * 2.2 + r(), h = r.range(1.1, 1.6), p = arc(g, a, h, .16, .016, [.34, .24, .2], [.42, .3, .34], L ? 1 : 3); for (let k = 0; k < (L ? 6 : 14); k++) { const t = k / (L ? 6 : 14), y = lerp(.68, 1.04, t), b = k * 2.4, o = [p[0] * y, p[1] * y, p[2] * y], q = [o[0] + Math.cos(b) * lerp(.1, .03, t), o[1] + .05, o[2] + Math.sin(b) * lerp(.1, .03, t)]; if (!L) g.stick(o, q, .005, .004, [.5, .36, .46]); t < .8 ? g.corolle(q, [Math.cos(b), .5, Math.sin(b)], 6, .055, OV(.013), .2, 0, [.62, .42, .74], [.7, .52, .82], r(), L ? 1 : 2) : g.ball(q[0], q[1], q[2], .018, [.5, .32, .62], .5, 4); } }
  },
  arisarum: (g, r, L) => { // Arisarum vulgare : spathe rayée, en capuchon
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + r() * .4, p = arc(g, a, r.range(.5, .8), .35, .02, [.34, .3, .18], [.28, .36, .16], 2); feuilleCoeur(g, p, a, r.range(.3, .42), [.07, .17, .04], [.13, .27, .07], L); }
    for (let i = 0; i < 2; i++) { const a = i * 2.6 + .7, p = arc(g, a, .45, .14, .02, [.4, .26, .2], [.45, .32, .22], 2); g.lathe(p, [[.03, 0], [.062, .06], [.066, .2], [.062, .34]], (t, k) => k % 2 ? [.78, .74, .62] : [.34, .16, .2], L ? 6 : 14); g.strip([p[0] - Math.cos(a) * .06, p[1] + .33, p[2] - Math.sin(a) * .06], Math.PI / 2 - a, 1.2, .3, OV(.085, .5), 2.3, [.3, .13, .17], [.2, .06, .1], L ? 3 : 8, -.5); if (!L) g.stick([p[0], p[1] + .2, p[2]], [p[0] + Math.cos(a) * .17, p[1] + .36, p[2] + Math.sin(a) * .17], .014, .02, [.42, .5, .2], [.42, .5, .2], 4); }
  },
};
function feuilleCoeur(g, p, a, s, c0, c1, L, spot) { // limbe en cœur, posé presque à plat
  const n = L ? 8 : 16, o = [Math.cos(a), Math.sin(a)], k0 = g.v(p[0], p[1], p[2], c0, .3, 0, 0); for (let i = 0; i <= n; i++) { const t = i / n * TAU, R = s * (.62 + .38 * Math.cos(t)) * (1 + .25 * Math.abs(Math.sin(t))) * (Math.abs(t - Math.PI) < .5 ? .75 : 1), f = Math.cos(t) * R + s * .12, q = Math.sin(t) * R * .95; g.v(p[0] + o[0] * f - o[1] * q, p[1] - .16 * f + .05 * Math.abs(q), p[2] + o[1] * f + o[0] * q, spot && i % 2 ? c1.map(v => v * 1.6 + .06) : c1, .9, Math.sin(t), f + s); if (i) g.i.push(k0, k0 + i, k0 + i + 1); }
}
function cyclamen(g, r, L, leaves, c0, c1, H) {
  for (let i = 0; i < leaves; i++) { const a = i * 1.1 + r() * .5, p = arc(g, a, r.range(.25, .5), .4, .016, [.42, .22, .18], [.42, .26, .18], 2); feuilleCoeur(g, p, a, r.range(.3, .42), [.05, .13, .045], [.09, .2, .07], L, true); }
  for (let i = 0; i < (L ? 3 : 4); i++) { const a = i * 1.7 + r(), h = H * r.range(.8, 1.1), p = arc(g, a, h, r.range(.12, .35), .011, [.4, .18, .16], [.55, .3, .28], L ? 1 : 4), q = [p[0] + Math.cos(a) * .08, p[1] - .07, p[2] + Math.sin(a) * .08]; g.stick(p, q, .011, .012, [.55, .3, .28]); g.ball(q[0], q[1] - .01, q[2], .036, c0.map(v => v * .7), .5, L ? 4 : 8, .9); g.corolle([q[0], q[1] - .015, q[2]], [-Math.cos(a) * .35, 1, -Math.sin(a) * .35], 5, .3, OV(.043, .85), .62, .85, c0, c1, r(), L ? 2 : 7); }
}
export const FLEURS = Object.keys(F).map(k => ({ k }));
// ce qui fleurit : 6 cases en pleine lumière, 3 à l'ombre (vide = rien) ; mois recoupés avec les observations corses de GBIF ; dernier nombre : densité à l'ombre
const P = 'paquerette', R = 'romulee', A = 'anemone', C = 'cyclamen', S = 'serapias', T = 'tuberaire', Li = 'lievre', B = 'briza', K = 'carline', Pr = 'prospero', C2 = 'cyclamen2', Ar = 'arisarum', o = null;
const MOIS = { mars: [[P, R, A, P, R, A], [C, Ar, Ar], .55], mai: [[B, S, T, B, T, B], [C, C, o], .45], juin: [[B, Li, T, B, Li, B], [o, o, o], 0], juillet: [[Li, K, B, K, B, Li], [o, o, o], 0], aout: [[K, B, K, o, K, B], [o, o, o], 0], septembre: [[Pr, K, Pr, Pr, o, K], [C2, C2, o], .55], novembre: [[o, o, o, o, o, o], [Ar, Ar, o], .45] };
export class Fleurs {
  constructor(scene, dens) {
    this.n = Math.round(dens); this.list = []; this.geo = {}; this.f = {};
    this.mat = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { vp: VEINS.vp, vb: 'vec3 transformed=position;vec3 org=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float bn=texture2D(uBurn,muv(org.xz)).r;float hk=position.y*position.y*.03*uWind;transformed.x+=hk*(sin(uT*1.9+org.x*.4)+.5*sin(uT*3.7+org.z));transformed.z+=hk*cos(uT*1.6+org.z*.4)*.7;vec2 aw=org.xz-uPl.xz;float ps=1.-smoothstep(.5,1.5,length(aw));transformed.y*=1.-ps*.72;transformed.xz+=aw*ps*position.y*.3;if(bn>.2)transformed=vec3(0.,-50.,0.);' + VEINS.vb, fp: VEINS.fp, fc: VEINS.fc, leafy: true, fade: true, th: 'turf' });
    for (const k in F) { const g = [false, true].map(l => { const q = new LeafGeo(); F[k](q, rng(k.length * 17 + k.charCodeAt(2)), l); return q.done(); }), M = [420, 1500].map((n, i) => { const o = new THREE.InstancedMesh(g[i], this.mat, n); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; scene.add(o); return o; }); this.geo[k] = g[0]; this.f[k] = flock([], [{ meshes: [M[0]], near: 0, far: 24 }, { meshes: [M[1]], near: 24, far: 115 }], null); }
  }
  /** Tire les pieds fleuris du mois, une fois pour toutes, sur tout le terrain. */
  season(n, noise, bloom) {
    const [sun, sh, ds] = MOIS[n], r = rng(4242), L = this.list = [], by = {}; for (const k in F) by[k] = [];
    for (let i = 0; i < this.n; i++) { const x = r.range(-158, 158), z = r.range(-158, 158), a = r(), b = r(), m = W.mapAt(x, z), shade = m[3] >= .34, cl = noise(x * .009, z * .009), nn = noise(x * .013 + .4, z * .013 + .4); if (!(shade ? a <= .62 * ds && cl >= .42 && m[1] <= .2 && m[2] <= .8 : m[0] >= .2 && 1 - m[0] <= cl * 1.5 && a <= .9 * bloom)) continue; const k = shade ? sh[Math.floor(nn * 5 + b * 1.3) % 3] : sun[Math.floor(nn * 9 + b * 1.3) % 6]; if (!k) continue; const s = r.range(.78, 1.2), y = W.height(x, z); L.push({ k, x, z }); by[k].push({ x, y: y + 1, z, r: 2, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y - .03, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), b * TAU * 7), new THREE.Vector3(s, s, s)) }); }
    for (const k in F) { this.f[k].items = by[k]; this.f[k].max = by[k].length; } redo();
  }
  at(x, z, rad) { let b = null, d = rad; for (const f of this.list) { const e = Math.hypot(f.x - x, f.z - z); if (e < d) { d = e; b = f; } } return b; }
}
